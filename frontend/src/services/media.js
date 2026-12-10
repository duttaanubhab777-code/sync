import axios from "axios";
import { getStoredToken, PY_URL_KEY, refreshAccessToken } from "./api.js";
import { compressMediaFile } from "../utils/compress.js";

// ---------------------------------------------------------------------------
// Upload engine: automatically waits and retries on offline/slow connections (without showing an error).
//   - Offline           : wait for the "online" event, then resume from where it stopped
//   - Large files (>10MB): upload in 6MB chunks; each chunk is saved so even if the network drops or the app closes,
//                          it resumes from the stalled chunk
//   - Stall             : abort and retry the request if no bytes transfer for 25 seconds
//   - Expired signature : fetch a fresh signature and restart
// When persistent: true (chat and story background queues), waits indefinitely until the network returns.
// When false (profile photos, etc.), waits briefly and then fails with a clear message.
// ---------------------------------------------------------------------------

const MAX_BYTES = 25 * 1024 * 1024;
// Show the "Send original" button in chat only for videos under 25 MB
export const SEND_ORIGINAL_MAX_BYTES = 25 * 1024 * 1024;
// Compress story videos only when larger than 25 MB (≤25MB uploads directly)
export const STORY_VIDEO_COMPRESS_THRESHOLD = 25 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
export const maxBytesFor = file =>
    detectMessageTypeFromFile(file) === "video" ? MAX_VIDEO_BYTES : MAX_BYTES;

// On fast connections (4G/5G/Wi-Fi), upload up to 20MB in one continuous high-speed stream (no pauses between chunks),
// and use 12MB chunks for files over 20MB to saturate TCP throughput. Use 6MB chunks on slower 2G/3G networks.
export const CHUNK_THRESHOLD = 20 * 1024 * 1024;
export const CHUNK_SIZE = 12 * 1024 * 1024; // Cloudinary: every chunk except the last must be >= 5MB
const SLOW_CHUNK_THRESHOLD = 10 * 1024 * 1024;
const SLOW_CHUNK_SIZE = 6 * 1024 * 1024;

const isSlowNetwork = () => {
    try {
        const t = navigator.connection?.effectiveType;
        return t === "slow-2g" || t === "2g" || t === "3g";
    } catch {
        return false;
    }
};
const STALL_MS = 25 * 1000;
const NON_PERSISTENT_MAX_ATTEMPTS = 6;
const NON_PERSISTENT_ONLINE_WAIT_MS = 3 * 60 * 1000;
const PERSISTENT_MAX_ATTEMPTS = 40; // Only give up after repeated failures while online

class UploadError extends Error {
    constructor(message, { retryable = false, offline = false, resign = false, status = 0 } = {}) {
        super(message);
        this.name = "UploadError";
        this.retryable = retryable;
        this.offline = offline;
        this.resign = resign;
        this.status = status;
    }
}

const abortError = () => {
    const e = new Error("Upload cancelled");
    e.name = "AbortError";
    e.cancelled = true;
    return e;
};

export const isCancelError = err => Boolean(err && (err.cancelled || err.name === "AbortError"));

const isOnline = () => typeof navigator === "undefined" || navigator.onLine !== false;

const sleep = (ms, signal) =>
    new Promise((resolve, reject) => {
        if (signal?.aborted) return reject(abortError());
        const t = setTimeout(() => {
            cleanup();
            resolve();
        }, ms);
        const onAbort = () => {
            clearTimeout(t);
            cleanup();
            reject(abortError());
        };
        const cleanup = () => signal?.removeEventListener("abort", onAbort);
        signal?.addEventListener("abort", onAbort);
    });

// Resolves when network returns (or maxMs elapses). Returns false on timeout, true when online
const waitForOnline = (signal, maxMs = Infinity) =>
    new Promise((resolve, reject) => {
        if (signal?.aborted) return reject(abortError());
        if (isOnline()) return resolve(true);
        let timer = null;
        const cleanup = () => {
            window.removeEventListener("online", onOnline);
            signal?.removeEventListener("abort", onAbort);
            if (timer) clearTimeout(timer);
        };
        const onOnline = () => {
            cleanup();
            resolve(true);
        };
        const onAbort = () => {
            cleanup();
            reject(abortError());
        };
        window.addEventListener("online", onOnline);
        signal?.addEventListener("abort", onAbort);
        if (Number.isFinite(maxMs)) {
            timer = setTimeout(() => {
                cleanup();
                resolve(false);
            }, maxMs);
        }
    });

const backoffMs = attempt => {
    const base = Math.min(30000, 1500 * 2 ** Math.max(0, attempt - 1));
    return base + Math.floor(Math.random() * 600);
};

// Smooth progress: browsers often report progress in big jumps, so estimate real speed and smoothly advance the bar 0→100.
// The bar never moves backward across chunks or retries (shown is monotonically increasing).
const createTracker = (total, onProgress, initialLoaded = 0) => {
    let loaded = Math.max(0, Math.min(initialLoaded, total));
    let realPct = total > 0 ? Math.min(99, (loaded / total) * 100) : 0;
    let shown = realPct;
    let speed = 0;
    let lastT = performance.now();
    let lastLoaded = loaded;
    let sendDone = false;
    let finished = false;
    let lastEmitted = -1;
    let phase = "uploading";
    let extra = {};

    const emit = (ph = phase) => {
        if (typeof onProgress !== "function") return;
        phase = ph;
        const pct = Math.min(100, Math.floor(shown));
        const remaining = Math.max(0, total - loaded);
        onProgress(pct, {
            precise: Math.min(100, shown),
            loaded: Math.min(loaded, total),
            total,
            speed,
            eta: speed > 1024 ? Math.ceil(remaining / speed) : null,
            phase,
            ...extra
        });
        lastEmitted = shown;
    };

    const timer = setInterval(() => {
        if (finished || phase === "waiting") return;
        if (shown < realPct) {
            shown = Math.min(realPct, shown + Math.max((realPct - shown) * 0.3, 0.6));
        } else if (!sendDone && speed > 0 && total > 0) {
            const lead = Math.min(realPct + 6, 98);
            shown = Math.max(shown, Math.min(lead, shown + ((speed * 0.1) / total) * 100 * 0.6));
        } else if (sendDone && shown < 99) {
            shown = Math.min(99, shown + 0.4);
        }
        if (Math.abs(shown - lastEmitted) >= 0.25) {
            emit(sendDone ? "processing" : "uploading");
        }
    }, 100);

    return {
        emit,
        setExtra(e) {
            extra = e || {};
        },
        bytes(absLoaded) {
            const now = performance.now();
            loaded = Math.max(0, Math.min(absLoaded, total));
            const dt = (now - lastT) / 1000;
            if (dt >= 0.15) {
                const instant = (loaded - lastLoaded) / dt;
                if (instant >= 0) speed = speed ? speed * 0.5 + instant * 0.5 : instant;
                lastT = now;
                lastLoaded = loaded;
            }
            if (total > 0) realPct = Math.min(99, (loaded / total) * 100);
        },
        // Start from the new offset after a retry
        reset(absLoaded) {
            loaded = absLoaded;
            lastLoaded = absLoaded;
            lastT = performance.now();
            speed = 0;
            realPct = Math.min(99, total > 0 ? (absLoaded / total) * 100 : 0);
            sendDone = false;
            extra = {};
        },
        sent() {
            sendDone = true;
            loaded = total;
            realPct = 99;
        },
        stop() {
            finished = true;
            clearInterval(timer);
        },
        finish() {
            finished = true;
            clearInterval(timer);
            return new Promise(resolve => {
                const done = () => {
                    shown = 100;
                    loaded = total;
                    extra = {};
                    emit("done");
                    resolve();
                };
                if (shown >= 96) return done();
                const ramp = setInterval(() => {
                    shown = Math.min(100, shown + Math.max((100 - shown) * 0.45, 1.5));
                    if (shown >= 99.5) {
                        clearInterval(ramp);
                        done();
                    } else {
                        emit("processing");
                    }
                }, 40);
            });
        }
    };
};

// Single XHR request (either the whole file or one chunk).
// In tracker, absLoaded = baseLoaded + bytes sent in this request.
const sendRequest = ({ url, formData, headers, signal, tracker, baseLoaded, partLength, isLast }) =>
    new Promise((resolve, reject) => {
        if (signal?.aborted) return reject(abortError());
        const xhr = new XMLHttpRequest();
        xhr.open("POST", url);
        Object.entries(headers || {}).forEach(([k, v]) => xhr.setRequestHeader(k, v));

        let settled = false;
        let lastActivity = Date.now();
        let stallWatch = null;
        let reason = "";

        const cleanup = () => {
            clearInterval(stallWatch);
            signal?.removeEventListener("abort", onAbort);
            window.removeEventListener("offline", onOffline);
        };
        const fail = err => {
            if (settled) return;
            settled = true;
            cleanup();
            reject(err);
        };
        const onAbort = () => {
            reason = "cancel";
            try {
                xhr.abort();
            } catch {
                /* ignore */
            }
        };
        // Abort immediately and wait instead of hanging when the network goes offline
        const onOffline = () => {
            reason = "offline";
            try {
                xhr.abort();
            } catch {
                /* ignore */
            }
        };
        signal?.addEventListener("abort", onAbort);
        window.addEventListener("offline", onOffline);

        stallWatch = setInterval(() => {
            if (Date.now() - lastActivity > STALL_MS) {
                reason = "stall";
                try {
                    xhr.abort();
                } catch {
                    /* ignore */
                }
            }
        }, 5000);

        xhr.upload.onprogress = evt => {
            lastActivity = Date.now();
            const sent = Math.min(evt.loaded, partLength);
            tracker.bytes(baseLoaded + sent);
        };
        xhr.upload.onload = () => {
            lastActivity = Date.now();
            if (isLast) tracker.sent();
        };
        xhr.onprogress = () => {
            lastActivity = Date.now();
        };

        xhr.onload = () => {
            if (settled) return;
            let body = null;
            try {
                body = JSON.parse(xhr.responseText);
            } catch {
                body = null;
            }
            const status = xhr.status;
            if (status >= 200 && status < 300 && (body || !isLast)) {
                settled = true;
                cleanup();
                return resolve(body || {});
            }
            const msg = body?.error?.message || `Upload failed (HTTP ${status})`;
            const staleSig = /signature|timestamp|stale|expired/i.test(msg);
            fail(
                new UploadError(msg, {
                    status,
                    retryable: status === 408 || status === 429 || status >= 500 || staleSig,
                    resign: staleSig
                })
            );
        };
        xhr.onerror = () =>
            fail(
                new UploadError("Network error while uploading.", {
                    retryable: true,
                    offline: !isOnline()
                })
            );
        xhr.ontimeout = () =>
            fail(new UploadError("Upload timed out.", { retryable: true }));
        xhr.onabort = () => {
            if (reason === "cancel" || signal?.aborted) return fail(abortError());
            if (reason === "offline") {
                return fail(new UploadError("Network lost.", { retryable: true, offline: true }));
            }
            return fail(
                new UploadError("Upload stalled.", { retryable: true, offline: !isOnline() })
            );
        };

        xhr.send(formData);
    });

// Failure classification: "cancel" | "retry" (transient network/server) | "fatal" (no point retrying)
const classifyError = err => {
    if (isCancelError(err)) return "cancel";
    if (err instanceof UploadError) return err.retryable ? "retry" : "fatal";
    if (err?.response) {
        const st = err.response.status;
        return st === 408 || st === 429 || st >= 500 ? "retry" : "fatal";
    }
    if (err?.code === "ERR_NETWORK" || err?.code === "ECONNABORTED") return "retry";
    return "fatal";
};

// Retry/wait loop. Returns result when attemptFn(attemptNo) succeeds; waits and retries on retryable failures
const runWithRetry = async (attemptFn, { persistent, signal, onWait, onResign }) => {
    const maxAttempts = persistent ? PERSISTENT_MAX_ATTEMPTS : NON_PERSISTENT_MAX_ATTEMPTS;
    let failures = 0;
    for (;;) {
        if (signal?.aborted) throw abortError();

        if (!isOnline()) {
            onWait?.({ reason: "offline", attempt: failures, retryIn: null });
            const back = await waitForOnline(
                signal,
                persistent ? Infinity : NON_PERSISTENT_ONLINE_WAIT_MS
            );
            if (!back) {
                throw new Error("No internet connection. Please check your network and try again.");
            }
            // Give the connection a brief moment to stabilize after coming back online
            await sleep(300, signal);
        }

        try {
            return await attemptFn(failures);
        } catch (err) {
            if (classifyError(err) !== "retry") throw err;

            if (err?.resign) onResign?.();

            // Offline failures do not count toward retry attempts: just wait for the network
            if (!(err?.offline || !isOnline())) failures += 1;
            if (failures >= maxAttempts) {
                throw new Error(
                    "Upload failed after several attempts. Please check your connection and try again."
                );
            }
            const retryIn = err?.offline || !isOnline() ? 0 : backoffMs(failures);
            onWait?.({
                reason: err?.offline || !isOnline() ? "offline" : "retry",
                attempt: failures,
                retryIn
            });
            if (retryIn) await sleep(retryIn, signal);
        }
    }
};

const newUploadId = () =>
    `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}${Math.random()
        .toString(36)
        .slice(2, 10)}`;

// Cloudinary signatures are valid for 1 hour; caching for 45 minutes avoids waiting on the
// Python service before every upload — uploads start immediately at full speed
const SIG_TTL_MS = 45 * 60 * 1000;
const sigCache = new Map(); // purpose -> { data, at }
const sigInflight = new Map(); // purpose -> Promise

export const clearSignatureCache = purpose => {
    if (purpose) sigCache.delete(purpose);
    else sigCache.clear();
};

export const prewarmUploadSignature = (purpose = "chat") => {
    try {
        const key = String(purpose || "chat");
        const hit = sigCache.get(key);
        if (hit && Date.now() - hit.at < SIG_TTL_MS) return;
        fetchUploadSignature({ purpose: key }).catch(() => {});
    } catch {
        /* ignore */
    }
};

// Fetch upload signature from the Python service (cached + refreshes token and retries on 401)
const fetchUploadSignature = async (options = {}) => {
    const cacheKey = String(options?.purpose || "chat");
    if (!options?.bypassCache) {
        const hit = sigCache.get(cacheKey);
        if (hit && Date.now() - hit.at < SIG_TTL_MS) return hit.data;
        if (sigInflight.has(cacheKey)) return sigInflight.get(cacheKey);
    }

    const work = (async () => {
    const pyBaseUrl = (
        import.meta.env.VITE_PYTHON_SERVICE_URL ||
        localStorage.getItem(PY_URL_KEY) ||
        ""
    ).replace(/\/+$/, "");

    if (!pyBaseUrl) {
        throw new Error(
            "The Python media service URL is not configured. Set PYTHON_SERVICE_URL in your deployment environment."
        );
    }

    const signBody = options?.purpose ? { purpose: options.purpose } : {};
    const sign = token =>
        axios.post(`${pyBaseUrl}/api/v1/media/sign`, signBody, {
            headers: { Authorization: `Bearer ${token}` },
            timeout: 20000
        });

    let signRes;
    try {
        signRes = await sign(getStoredToken());
    } catch (err) {
        if (err.response?.status === 401) {
            signRes = await sign(await refreshAccessToken());
        } else if (!err.response) {
            // Network error: the retry loop will try again
            throw new UploadError("Network error while preparing the upload.", {
                retryable: true,
                offline: !isOnline()
            });
        } else if (err.response.status >= 500 || err.response.status === 429) {
            throw new UploadError("The media service is busy. Retrying...", {
                retryable: true,
                status: err.response.status
            });
        } else {
            throw new Error(
                err.response?.data?.message ||
                    "Unable to obtain an upload signature from the media service."
            );
        }
    }

    const signData = signRes.data?.data || signRes.data;
    const { cloudName, apiKey, signature } = signData || {};
    if (!cloudName || !apiKey || !signature) {
        throw new Error("Invalid upload signature from Python service");
    }
    sigCache.set(cacheKey, { data: signData, at: Date.now() });
    return signData;
    })().finally(() => {
        sigInflight.delete(cacheKey);
    });

    if (!options?.bypassCache) sigInflight.set(cacheKey, work);
    return work;
};

const buildFields = (signData, resourceEndpoint) => {
    const fields = {
        api_key: signData.apiKey,
        timestamp: String(signData.timestamp)
    };
    if (signData.folder) fields.folder = signData.folder;
    // If the server signed allowed_formats (ENFORCE_ALLOWED_FORMATS enabled), send the exact same value
    if (signData.allowedFormats) fields.allowed_formats = signData.allowedFormats;
    fields.signature = signData.signature;
    return {
        url: `https://api.cloudinary.com/v1_1/${signData.cloudName}/${resourceEndpoint}/upload`,
        fields
    };
};

// Upload a single file to Cloudinary (with retry + resumable chunks). Returns Cloudinary's JSON
const uploadFileResilient = async (
    file,
    { purpose, persistent, signal, onProgress, initialChunkState, onChunkCommitted }
) => {
    const total = file.size;
    const detectedType = detectMessageTypeFromFile(file);
    // Using /raw/upload for documents ensures PDF/ZIP/DOCX are safely delivered as original files
    const resourceEndpoint = detectedType === "file" ? "raw" : "auto";
    const slowNet = isSlowNetwork();
    const chunkThreshold = slowNet ? SLOW_CHUNK_THRESHOLD : CHUNK_THRESHOLD;
    const chunkSize = slowNet ? SLOW_CHUNK_SIZE : CHUNK_SIZE;
    const useChunks = total > chunkThreshold;

    // Previously saved chunk state (resumes from the last incomplete chunk even after app close/reload)
    const canResume =
        useChunks &&
        initialChunkState &&
        initialChunkState.uploadId &&
        initialChunkState.signData &&
        Number(initialChunkState.offset) > 0 &&
        Number(initialChunkState.offset) < total &&
        Number(initialChunkState.total) === total;

    let signData = canResume ? initialChunkState.signData : null;
    let uploadId = canResume ? initialChunkState.uploadId : newUploadId();
    let offset = canResume ? Number(initialChunkState.offset) : 0;

    const tracker = createTracker(total, onProgress, offset);

    const handleWait = info => {
        tracker.setExtra({
            waitReason: info.reason,
            waitAttempt: info.attempt,
            waitRetryIn: info.retryIn
        });
        tracker.emit("waiting");
    };
    const resumeEmit = () => {
        tracker.setExtra({});
        tracker.reset(useChunks ? offset : 0);
        tracker.emit("uploading");
    };

    try {
        tracker.emit("uploading");
        const result = await runWithRetry(
            async () => {
                if (!signData) signData = await fetchUploadSignature({ purpose });
                const { url, fields } = buildFields(signData, resourceEndpoint);
                resumeEmit();

                if (!useChunks) {
                    const fd = new FormData();
                    Object.entries(fields).forEach(([k, v]) => fd.append(k, v));
                    fd.append("file", file);
                    return sendRequest({
                        url,
                        formData: fd,
                        headers: {},
                        signal,
                        tracker,
                        baseLoaded: 0,
                        partLength: total,
                        isLast: true
                    });
                }

                let last = null;
                while (offset < total) {
                    const end = Math.min(offset + chunkSize, total);
                    const isLast = end >= total;
                    const part = file.slice(offset, end);
                    const fd = new FormData();
                    Object.entries(fields).forEach(([k, v]) => fd.append(k, v));
                    fd.append("file", part, file.name || "file");
                    last = await sendRequest({
                        url,
                        formData: fd,
                        headers: {
                            "X-Unique-Upload-Id": uploadId,
                            "Content-Range": `bytes ${offset}-${end - 1}/${total}`
                        },
                        signal,
                        tracker,
                        baseLoaded: offset,
                        partLength: end - offset,
                        isLast
                    });
                    offset = end; // This chunk is confirmed; retries or restarts will continue from here
                    tracker.bytes(offset);
                    if (!isLast && typeof onChunkCommitted === "function") {
                        onChunkCommitted({ uploadId, offset, total, signData });
                    }
                }
                return last;
            },
            {
                persistent,
                signal,
                onWait: handleWait,
                onResign: () => {
                    // Expired signature: clear cache and restart with a new signature and upload id
                    clearSignatureCache(purpose || "chat");
                    signData = null;
                    uploadId = newUploadId();
                    offset = 0;
                    if (typeof onChunkCommitted === "function") onChunkCommitted(null);
                }
            }
        );
        await tracker.finish();
        return result;
    } catch (err) {
        tracker.stop();
        throw err;
    }
};

// Shrink image/video on-device. Returns the file to upload (falls back to original on failure or cancel)
// options.compressSignal: aborting sends the original file (video "Send original")
export const prepareMediaFile = async (file, onProgress, options = {}) => {
    const originalSize = file.size;
    const originalKind = detectMessageTypeFromFile(file);
    const willCompress =
        options?.compress === true && (originalKind === "image" || originalKind === "video");
    const report = (pct, info) => {
        if (typeof onProgress !== "function") return;
        onProgress(pct, { originalSize, compressedSize: file.size, willCompress, ...info });
    };

    if (!willCompress) {
        report(0, { phase: "preparing", total: originalSize });
        return file;
    }
    report(0, { phase: "compressing", total: originalSize });
    // options.trim = { start, end } (seconds): keep only that video segment (story trim)
    const trim = originalKind === "video" && options?.trim ? options.trim : null;
    const out = await compressMediaFile(file, {
        signal: options?.compressSignal,
        force: Boolean(options?.forceCompress) || Boolean(trim),
        trim,
        onProgress: (compressPct, detail) =>
            report(0, {
                phase: "compressing",
                total: originalSize,
                compressPct,
                compressCurrent: detail?.current,
                compressDuration: detail?.duration,
                compressRetry: detail?.retry || 0
            })
    });
    return out;
};

// Upload the compressed (or original) file; result is ready to attach directly to a message or story
export const uploadPreparedFile = async (file, onProgress, options = {}, sizes = {}) => {
    if (!file) throw new Error("No file selected");
    const maxBytes = maxBytesFor(file);
    if (file.size > maxBytes) {
        throw new Error(`File is too large (max ${Math.round(maxBytes / (1024 * 1024))} MB)`);
    }
    const originalSize = sizes.originalSize ?? file.size;
    const compressedSize = file.size;
    const willCompress = Boolean(sizes.willCompress);
    const report = (pct, info) => {
        if (typeof onProgress !== "function") return;
        onProgress(pct, { originalSize, compressedSize, willCompress, ...info });
    };

    report(0, { phase: "uploading", total: file.size });
    const data = await uploadFileResilient(file, {
        purpose: options?.purpose,
        persistent: options?.persistent === true,
        signal: options?.signal,
        initialChunkState: options?.initialChunkState || null,
        onChunkCommitted: options?.onChunkCommitted,
        onProgress: (pct, info) => report(pct, info)
    });

    return {
        url: data.secure_url,
        publicId: data.public_id,
        mime: file.type || `${data.resource_type}/${data.format || "bin"}`,
        fileName: file.name || "",
        bytes: data.bytes,
        width: data.width,
        height: data.height,
        duration: data.duration
    };
};

// options.purpose (optional): "chat" (default) | "voice" | "avatar" | "story" | "group"
// When options.compress === true, shrink images/videos on-device before uploading.
// options.compressSignal / options.signal (AbortSignal, optional).
// When options.persistent === true, wait until the network returns (chat and story background queues).
export const uploadMediaToCloudinary = async (file, onProgress, options = {}) => {
    if (!file) throw new Error("No file selected");
    const originalSize = file.size;
    const originalKind = detectMessageTypeFromFile(file);
    const willCompress =
        options?.compress === true && (originalKind === "image" || originalKind === "video");

    const prepared = await prepareMediaFile(file, onProgress, options);
    return uploadPreparedFile(prepared, onProgress, options, { originalSize, willCompress });
};

export const detectMessageTypeFromFile = file => {
    const mime = (file?.type || "").toLowerCase();
    if (mime.startsWith("image/")) return "image";
    if (mime.startsWith("video/")) return "video";
    if (mime.startsWith("audio/")) return "audio";

    // Some Android WebView file pickers leave MIME empty, so fall back to file extension
    const name = (file?.name || "").toLowerCase();
    if (/\.(jpe?g|png|webp|gif|heic|heif|avif)$/.test(name)) return "image";
    if (/\.(mp4|mov|webm|m4v|3gp|ogv|mkv)$/.test(name)) return "video";
    if (/\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|weba)$/.test(name)) return "audio";
    return "file";
};
