// WhatsApp-style background queue ("outbox") for sending chat and story images/videos/files/voice/text.
//
// Features:
//   - Compression, upload, and sending for both chat and stories run outside the page (in this module)
//   - Video compression and upload continue smoothly even when the tab/app goes to the background
//   - Waits without showing an error if offline, and automatically resumes from the stopped chunk when back online
//   - Files, chunk state, and auth metadata are stored in IndexedDB:
//       * If the tab is closed, Service Worker Background Sync ("sync-outbox") finishes uploading and sending in the background
//       * If the app closes/crashes, it automatically resumes remaining work on next launch
//   - Story videos are only compressed if > 25 MB; in chat, "Send original" is only available for videos < 25 MB
//   - On Android app, a foreground service stays active during compression/upload
//   - Server prevents duplicates via clientMsgId / clientStoryId, so retries never send twice
import { store } from "../store/index.js";
import {
    addOptimisticMessage,
    confirmMessageSent,
    markMessageFailed,
    markMessageRetrying,
    removeLocalMessage
} from "../store/chatSlice.js";
import { fetchStories } from "../store/storySlice.js";
import {
    api,
    getStoredRefreshToken,
    getStoredToken,
    PY_URL_KEY
} from "./api.js";
import {
    detectMessageTypeFromFile,
    isCancelError,
    clearSignatureCache,
    prepareMediaFile,
    prewarmUploadSignature,
    SEND_ORIGINAL_MAX_BYTES,
    STORY_VIDEO_COMPRESS_THRESHOLD,
    uploadPreparedFile
} from "./media.js";
import { emitWithAck, getSocket, isPermanentSendError } from "./socket.js";
import { playSound } from "./sounds.js";
import { generateClientMsgId } from "../utils/format.js";

// ---------------------------------------------------------------------------
// IndexedDB (v2: "jobs" + "meta"). The Service Worker also reads this same DB.
// ---------------------------------------------------------------------------
const DB_NAME = "sync-outbox";
const DB_VERSION = 2;
const STORE_JOBS = "jobs";
const STORE_META = "meta";
const BG_SYNC_TAG = "sync-outbox";
let dbPromise = null;

const openDb = () => {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(resolve => {
        try {
            if (typeof indexedDB === "undefined") return resolve(null);
            const req = indexedDB.open(DB_NAME, DB_VERSION);
            req.onupgradeneeded = () => {
                const db = req.result;
                if (!db.objectStoreNames.contains(STORE_JOBS)) {
                    db.createObjectStore(STORE_JOBS, { keyPath: "id" });
                }
                if (!db.objectStoreNames.contains(STORE_META)) {
                    db.createObjectStore(STORE_META, { keyPath: "key" });
                }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => resolve(null);
            req.onblocked = () => resolve(null);
        } catch {
            resolve(null);
        }
    });
    return dbPromise;
};

const withStore = async (storeName, mode, run) => {
    try {
        const db = await openDb();
        if (!db) return null;
        return await new Promise(resolve => {
            let result = null;
            const tx = db.transaction(storeName, mode);
            const os = tx.objectStore(storeName);
            const req = run(os);
            if (req) {
                req.onsuccess = () => {
                    result = req.result;
                };
            }
            tx.oncomplete = () => resolve(result);
            tx.onerror = () => resolve(null);
            tx.onabort = () => resolve(null);
        });
    } catch {
        return null;
    }
};

const dbPut = job => withStore(STORE_JOBS, "readwrite", os => os.put(job));
const dbDelete = id => withStore(STORE_JOBS, "readwrite", os => os.delete(id));
const dbAll = async () => (await withStore(STORE_JOBS, "readonly", os => os.getAll())) || [];
const dbClearJobs = () => withStore(STORE_JOBS, "readwrite", os => os.clear());
const dbPutMeta = rec => withStore(STORE_META, "readwrite", os => os.put(rec));
const dbClearMeta = () => withStore(STORE_META, "readwrite", os => os.clear());

// Service Worker cannot read localStorage, so tokens and URLs are stored in IndexedDB meta
const syncAuthMeta = () => {
    try {
        const me = store.getState().auth.user;
        const accessToken = getStoredToken();
        if (!me?._id || !accessToken) return;
        const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
        const pyBaseUrl = (
            import.meta.env.VITE_PYTHON_SERVICE_URL ||
            localStorage.getItem(PY_URL_KEY) ||
            ""
        ).replace(/\/+$/, "");
        dbPutMeta({
            key: "auth",
            userId: String(me._id),
            accessToken,
            refreshToken: getStoredRefreshToken() || "",
            apiBaseUrl,
            pyBaseUrl,
            updatedAt: Date.now()
        });
    } catch {
        /* ignore */
    }
};

// Register Background Sync if supported by the browser (SW will run when online even if the tab is closed)
const registerBackgroundSync = async () => {
    try {
        if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
        const reg = await navigator.serviceWorker.ready;
        if (reg && "sync" in reg && typeof reg.sync.register === "function") {
            await reg.sync.register(BG_SYNC_TAG);
        }
    } catch {
        /* Not all browsers support Background Sync; pagehide message and reopen resume will handle it */
    }
};

const notifySwBackgroundTakeover = () => {
    try {
        if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
        const sw = navigator.serviceWorker.controller;
        if (sw) sw.postMessage({ type: "SYNC_OUTBOX_BG" });
    } catch {
        /* ignore */
    }
};

// ---------------------------------------------------------------------------
// State (for UI via useSyncExternalStore)
// ---------------------------------------------------------------------------
// entry = { job, stage, pct, info, error, ctrl, compressCtrl, cancelled, previewUrl, running }
// stage: "queued" | "compressing" | "uploading" | "sending" | "failed"
const entries = new Map();
let snapshot = [];
const listeners = new Set();
let lastKeepAlive = null;

const toView = e => ({
    id: e.job.id,
    kind: e.job.kind || "chat",
    conversationId: e.job.conversationId || "",
    storyType: e.job.storyType || e.job.type || "",
    caption: e.job.caption || "",
    stage: e.stage,
    pct: e.pct,
    info: e.info,
    error: e.error,
    name: e.job.fileName || (e.job.kind === "story" ? "Story" : ""),
    size: e.job.originalSize || 0,
    file: e.job.file || null
});

const emit = () => {
    snapshot = [...entries.values()].map(toView);
    listeners.forEach(l => {
        try {
            l();
        } catch {
            /* ignore */
        }
    });
    updateKeepAlive();
};

export const subscribeOutbox = listener => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};
export const getOutboxSnapshot = () => snapshot;

// ---------------------------------------------------------------------------
// Android: foreground service during compression/upload (if native bridge is available)
// ---------------------------------------------------------------------------
const ACTIVE_STAGES = new Set(["queued", "compressing", "uploading", "sending"]);

function updateKeepAlive() {
    const active = [...entries.values()].filter(e => ACTIVE_STAGES.has(e.stage));
    const compressing = active.some(e => e.stage === "compressing");
    const stories = active.filter(e => e.job.kind === "story").length;
    const key = active.length
        ? `on:${active.length}:${compressing ? "c" : "u"}:${stories}`
        : "off";
    if (key === lastKeepAlive) return;
    lastKeepAlive = key;
    try {
        const bridge = typeof window !== "undefined" ? window.SyncNativeNotif : null;
        if (bridge && typeof bridge.setUploadActive === "function") {
            let text = "";
            if (active.length === 1) {
                if (compressing) text = "Compressing video in background…";
                else if (stories === 1) text = "Posting story in background…";
                else text = "Sending 1 file…";
            } else if (active.length > 1) {
                text = compressing
                    ? `Processing ${active.length} items in background…`
                    : `Sending ${active.length} items…`;
            }
            bridge.setUploadActive(active.length > 0, text);
        }
    } catch {
        /* No issue if native bridge is unavailable or fails */
    }
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------
const safeObjectUrl = blob => {
    if (!blob) return "";
    try {
        return URL.createObjectURL(blob);
    } catch {
        return "";
    }
};
const revoke = url => {
    if (!url) return;
    try {
        URL.revokeObjectURL(url);
    } catch {
        /* ignore */
    }
};
const clone = v => {
    try {
        return v == null ? v : JSON.parse(JSON.stringify(v));
    } catch {
        return null;
    }
};
const isOnline = () => typeof navigator === "undefined" || navigator.onLine !== false;

const sleep = (ms, signal) =>
    new Promise((resolve, reject) => {
        if (signal?.aborted) return reject(Object.assign(new Error("cancelled"), { cancelled: true }));
        const t = setTimeout(() => {
            signal?.removeEventListener("abort", onAbort);
            resolve();
        }, ms);
        const onAbort = () => {
            clearTimeout(t);
            reject(Object.assign(new Error("cancelled"), { cancelled: true }));
        };
        signal?.addEventListener("abort", onAbort, { once: true });
    });

const waitForOnline = (signal, maxMs = Infinity) =>
    new Promise((resolve, reject) => {
        if (signal?.aborted) return reject(Object.assign(new Error("cancelled"), { cancelled: true }));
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
            reject(Object.assign(new Error("cancelled"), { cancelled: true }));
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

const friendlyError = code => {
    switch (String(code || "")) {
        case "BLOCKED":
            return "You can't send messages in this chat.";
        case "FORBIDDEN_NOT_MEMBER":
            return "You are no longer a member of this chat.";
        case "ONLY_ADMINS_CAN_MESSAGE":
            return "Only admins can send messages in this group.";
        case "INVALID_MEDIA_URL":
            return "The uploaded file was rejected. Please try again.";
        default:
            return "Could not send. Tap to retry.";
    }
};

const buildOptimistic = (job, previewUrl) => {
    const me = store.getState().auth.user;
    return {
        _id: `temp_${job.id}`,
        conversationId: job.conversationId,
        clientMsgId: job.id,
        sender: {
            _id: me?._id,
            username: me?.username,
            fullName: me?.fullName,
            avatar: me?.avatar
        },
        type: job.type,
        text: job.caption || "",
        media: {
            url: previewUrl,
            mime: job.fileType,
            fileName: job.fileName,
            bytes: job.originalSize,
            ...(job.duration > 0 ? { duration: job.duration } : {})
        },
        location: null,
        contact: null,
        replyTo: job.replyTo || null,
        status: "sent",
        optimistic: true,
        failed: false,
        uploadLocal: true,
        createdAt: new Date(job.createdAt).toISOString()
    };
};

const persist = job => dbPut({ ...job });

const setStage = (entry, stage, extra = {}) => {
    entry.stage = stage;
    Object.assign(entry, extra);
    emit();
};

const setProgress = (entry, pct, info) => {
    entry.pct = pct;
    entry.info = info;
    emit();
};

// ---------------------------------------------------------------------------
// Single-concurrency compression lock (to maintain smooth 30fps without overloading CPU/GPU)
// ---------------------------------------------------------------------------
let compressChain = Promise.resolve();
const withCompressLock = fn => {
    const run = compressChain.then(fn, fn);
    compressChain = run.catch(() => {});
    return run;
};

// ---------------------------------------------------------------------------
// Job execution (Chat + Story)
// ---------------------------------------------------------------------------
const compressPhase = async (entry, signal) => {
    const { job } = entry;
    const file = job.file;
    if (!file) return null;

    return withCompressLock(async () => {
        if (entry.cancelled || signal?.aborted) {
            throw Object.assign(new Error("cancelled"), { cancelled: true });
        }
        setStage(entry, "compressing", {
            pct: 0,
            info: {
                phase: "compressing",
                file: job.file,
                name: job.fileName,
                total: job.file.size,
                originalSize: job.file.size,
                willCompress: true,
                trimming: Boolean(job.options?.trim)
            }
        });

        // No longer aborts when backgrounded — video.js smoothly compresses in the background on its own
        const ctrl = new AbortController();
        entry.compressCtrl = ctrl;
        const onOuterAbort = () => ctrl.abort();
        signal?.addEventListener("abort", onOuterAbort, { once: true });
        try {
            return await prepareMediaFile(
                file,
                (pct, info) =>
                    setProgress(entry, info?.compressPct ?? pct, {
                        file: job.file,
                        name: job.fileName,
                        trimming: Boolean(job.options?.trim),
                        ...info
                    }),
                {
                    compress: true,
                    forceCompress: Boolean(job.options?.forceCompress),
                    trim: job.options?.trim || null,
                    compressSignal: ctrl.signal
                }
            );
        } finally {
            signal?.removeEventListener("abort", onOuterAbort);
            entry.compressCtrl = null;
        }
    });
};

// Send chat message: uses socket if Socket.IO is connected, otherwise REST POST /api/v1/messages (clientMsgId is idempotent on both paths)
const sendChatPhase = async (entry, signal) => {
    const { job } = entry;
    const wire = {
        conversationId: job.conversationId,
        clientMsgId: job.id,
        type: job.type,
        text: job.caption || "",
        media: job.media,
        location: null,
        contact: null,
        replyTo: job.replyToId || null
    };
    let hardFailures = 0;
    for (;;) {
        if (signal.aborted) throw Object.assign(new Error("cancelled"), { cancelled: true });
        if (!isOnline()) {
            setProgress(entry, 99, {
                phase: "waiting",
                waitReason: "offline",
                file: job.file,
                name: job.fileName
            });
            await waitForOnline(signal);
            await sleep(600, signal);
        }

        const s = getSocket();
        if (s && s.connected) {
            const ack = await emitWithAck("message:send", wire, 15000);
            if (ack?.ok && ack.message) {
                store.dispatch(confirmMessageSent({ clientMsgId: job.id, message: ack.message }));
                return;
            }
            if (isPermanentSendError(ack?.error)) {
                throw Object.assign(new Error(friendlyError(ack.error)), { permanent: true });
            }
            if (!ack?.retryable) {
                hardFailures += 1;
                if (hardFailures >= 6) {
                    throw Object.assign(new Error(friendlyError(ack?.error)), { permanent: true });
                }
            }
        } else {
            // Send immediately via REST if online even when Socket is disconnected
            try {
                const res = await api.post("/api/v1/messages", wire, { timeout: 20000 });
                const msg = res.data?.data?.message || res.data?.data;
                if (msg) {
                    store.dispatch(confirmMessageSent({ clientMsgId: job.id, message: msg }));
                    return;
                }
            } catch (err) {
                const code = err?.response?.data?.error || err?.response?.data?.message;
                const status = err?.response?.status || 0;
                if (isPermanentSendError(code) || (status >= 400 && status < 500 && status !== 408 && status !== 429 && status !== 401)) {
                    throw Object.assign(new Error(friendlyError(code) || err?.response?.data?.message || "Could not send."), {
                        permanent: true
                    });
                }
                if (isOnline()) hardFailures += 1;
            }
        }

        setProgress(entry, 99, {
            phase: "waiting",
            waitReason: isOnline() ? "retry" : "offline",
            file: job.file,
            name: job.fileName
        });
        await sleep(Math.min(10000, 1200 * Math.max(1, hardFailures)), signal);
    }
};

// Post story (auto-retries on offline/network error)
const sendStoryPhase = async (entry, signal) => {
    const { job } = entry;
    const payload = {
        type: job.storyType || job.type || "text",
        caption: job.caption || "",
        backgroundColor: job.backgroundColor || "#0F4C3A",
        clientStoryId: job.id
    };
    if (job.media) payload.media = job.media;

    let hardFailures = 0;
    for (;;) {
        if (signal.aborted) throw Object.assign(new Error("cancelled"), { cancelled: true });
        if (!isOnline()) {
            setProgress(entry, 99, {
                phase: "waiting",
                waitReason: "offline",
                file: job.file,
                name: job.fileName || "Story"
            });
            await waitForOnline(signal);
            await sleep(600, signal);
        }

        try {
            await api.post("/api/v1/stories", payload, { timeout: 25000 });
            store.dispatch(fetchStories());
            return;
        } catch (err) {
            const status = err?.response?.status || 0;
            const retryable =
                !err?.response || status === 408 || status === 429 || status >= 500;
            if (!retryable) {
                throw Object.assign(
                    new Error(err?.response?.data?.message || "Could not post story."),
                    { permanent: true }
                );
            }
            if (isOnline()) {
                hardFailures += 1;
                if (hardFailures >= 20) {
                    throw new Error("Could not post story. Tap to retry.");
                }
            }
            setProgress(entry, 99, {
                phase: "waiting",
                waitReason: isOnline() ? "retry" : "offline",
                file: job.file,
                name: job.fileName || "Story"
            });
            await sleep(Math.min(12000, 1500 * Math.max(1, hardFailures)), signal);
        }
    }
};

const finishSuccess = entry => {
    const { job } = entry;
    entries.delete(job.id);
    dbDelete(job.id);
    const url = entry.previewUrl;
    setTimeout(() => revoke(url), 1500);
    emit();
};

const finishFailed = (entry, err) => {
    const { job } = entry;
    const message = (err && err.message) || "Could not send. Tap to retry.";
    job.error = message;
    job.stage = "failed";
    job.retryable = !err?.permanent;
    persist(job);
    if (job.kind !== "story") {
        store.dispatch(
            markMessageFailed({
                conversationId: job.conversationId,
                clientMsgId: job.id,
                error: message
            })
        );
    }
    playSound("error");
    setStage(entry, "failed", { error: message, pct: 0, info: null });
};

const runEntry = async entry => {
    const { job } = entry;
    const ctrl = new AbortController();
    entry.ctrl = ctrl;
    entry.running = true;
    entry.error = "";
    syncAuthMeta();

    try {
        const needsUpload = Boolean(job.file) && !job.media;
        if (needsUpload) {
            let file = job.prepared || job.file;

            // Prefetch upload signature during compression (so upload starts at 0ms)
            prewarmUploadSignature(job.options?.purpose || (job.kind === "story" ? "story" : "chat"));
            if (!job.prepared && !job.compressDone && job.options?.compress) {
                const out = await compressPhase(entry, ctrl.signal);
                if (entry.cancelled || ctrl.signal.aborted) {
                    throw Object.assign(new Error("cancelled"), { cancelled: true });
                }
                file = out;
                // Once compressed, no need to compress again (even on retry/restart)
                job.prepared = out !== job.file ? out : null;
                job.compressDone = true;
                job.chunkState = null;
                await persist(job);
            }

            setStage(entry, "uploading", {
                pct: job.chunkState?.offset && file.size
                    ? Math.floor((job.chunkState.offset / file.size) * 100)
                    : 0,
                info: {
                    phase: "uploading",
                    file: job.file,
                    name: job.fileName,
                    total: file.size,
                    originalSize: job.file.size,
                    compressedSize: file.size,
                    willCompress: Boolean(job.options?.compress)
                }
            });

            const media = await uploadPreparedFile(
                file,
                (pct, info) => setProgress(entry, pct, { file: job.file, name: job.fileName, ...info }),
                {
                    purpose: job.options?.purpose,
                    persistent: true,
                    signal: ctrl.signal,
                    initialChunkState: job.chunkState || null,
                    onChunkCommitted: chunkState => {
                        job.chunkState = chunkState;
                        persist(job);
                    }
                },
                { originalSize: job.file.size, willCompress: Boolean(job.options?.compress) }
            );
            if (!media.duration && job.duration > 0) media.duration = job.duration;
            job.media = media;
            job.chunkState = null;
            job.stage = "sending";
            await persist(job); // Already uploaded: won't need to re-upload even if the app closes
        }

        setStage(entry, "sending", {
            pct: 100,
            info: { phase: "processing", file: job.file, name: job.fileName || "Story" }
        });

        if (job.kind === "story") {
            await sendStoryPhase(entry, ctrl.signal);
        } else {
            await sendChatPhase(entry, ctrl.signal);
        }
        finishSuccess(entry);
    } catch (err) {
        if (entry.cancelled || isCancelError(err) || err?.cancelled) {
            return;
        }
        finishFailed(entry, err);
    } finally {
        entry.ctrl = null;
        entry.running = false;
        activeWorkers = Math.max(0, activeWorkers - 1);
        emit();
        pump();
    }
};

// Up to 2 jobs run concurrently (e.g., an image/story can send alongside a large video upload)
// Compression runs one at a time via a separate lock to prevent frame drops
const MAX_CONCURRENT_JOBS = 3;
let activeWorkers = 0;

const pump = () => {
    while (activeWorkers < MAX_CONCURRENT_JOBS) {
        const next = [...entries.values()].find(e => e.stage === "queued" && !e.running);
        if (!next) break;
        activeWorkers += 1;
        next.running = true;
        runEntry(next);
    }
};

// ---------------------------------------------------------------------------
// External API
// ---------------------------------------------------------------------------
const makeEntry = (job, previewUrl) => ({
    job,
    stage: job.stage === "failed" ? "failed" : "queued",
    pct: 0,
    info: null,
    error: job.error || "",
    ctrl: null,
    compressCtrl: null,
    cancelled: false,
    running: false,
    previewUrl
});

// Enqueue a chat media file for sending. Shows preview in chat immediately; rest runs in the background.
export const enqueueMediaMessage = ({
    file,
    conversationId,
    caption = "",
    replyToMessage = null,
    asDocument = false,
    purpose,
    type,
    duration = 0,
    // Video trim range: { start, end } in seconds (full video if omitted)
    trim = null
}) => {
    const me = store.getState().auth.user;
    const id = generateClientMsgId();
    const msgType = type || detectMessageTypeFromFile(file);

    const hasTrim =
        !asDocument &&
        msgType === "video" &&
        Boolean(trim) &&
        Number.isFinite(Number(trim.start)) &&
        Number.isFinite(Number(trim.end)) &&
        Number(trim.end) > Number(trim.start);
    const trimRange = hasTrim ? { start: Number(trim.start), end: Number(trim.end) } : null;
    const replyTo = replyToMessage
        ? clone({
              _id: replyToMessage._id,
              text: replyToMessage.text,
              type: replyToMessage.type,
              sender: replyToMessage.sender,
              media: replyToMessage.media,
              location: replyToMessage.location,
              contact: replyToMessage.contact
          })
        : null;

    const job = {
        id,
        kind: "chat",
        userId: String(me?._id || ""),
        conversationId: String(conversationId),
        type: msgType,
        caption: caption || "",
        replyTo,
        replyToId: replyToMessage?._id || null,
        options: {
            compress: !asDocument && (msgType === "image" || msgType === "video"),
            // Trimmed video is always encoded regardless of size (trimming requires encoding)
            forceCompress:
                !asDocument && msgType === "video" && (hasTrim || file.size >= SEND_ORIGINAL_MAX_BYTES),
            trim: trimRange,
            purpose: purpose || "chat"
        },
        file,
        fileName: file.name || "",
        fileType: file.type || "",
        originalSize: file.size,
        duration: trimRange
            ? trimRange.end - trimRange.start
            : Number(duration) > 0
              ? Number(duration)
              : 0,
        prepared: null,
        compressDone: false,
        chunkState: null,
        media: null,
        stage: "queued",
        retryable: true,
        error: "",
        createdAt: Date.now()
    };

    const previewUrl = safeObjectUrl(file);
    const entry = makeEntry(job, previewUrl);
    entries.set(id, entry);

    store.dispatch(addOptimisticMessage(buildOptimistic(job, previewUrl)));
    playSound("send");

    syncAuthMeta();
    persist(job);
    registerBackgroundSync();
    emit();
    pump();
    return id;
};

// Enqueue a story (text / image / video) in the background queue.
// Rule: story videos > 25 MB get smooth compression; <= 25 MB upload directly.
export const enqueueStoryUpload = ({
    type = "text",
    caption = "",
    backgroundColor = "#0F4C3A",
    file = null,
    // Video story trim range: { start, end } in seconds (full video if omitted)
    trim = null
}) => {
    const me = store.getState().auth.user;
    const id = generateClientMsgId();
    const detected = file ? detectMessageTypeFromFile(file) : "text";
    const storyType =
        type === "text" || !file ? "text" : detected === "video" ? "video" : "image";

    const hasTrim =
        storyType === "video" &&
        Boolean(trim) &&
        Number.isFinite(Number(trim.start)) &&
        Number.isFinite(Number(trim.end)) &&
        Number(trim.end) > Number(trim.start);
    const trimRange = hasTrim ? { start: Number(trim.start), end: Number(trim.end) } : null;

    // Trimmed video is always encoded regardless of size (trimming requires encoding)
    const shouldCompress =
        storyType === "image"
            ? true
            : storyType === "video"
              ? hasTrim || Boolean(file && file.size > STORY_VIDEO_COMPRESS_THRESHOLD)
              : false;

    const job = {
        id,
        kind: "story",
        userId: String(me?._id || ""),
        conversationId: "",
        type: storyType,
        storyType,
        caption: String(caption || "").trim(),
        backgroundColor: backgroundColor || "#0F4C3A",
        options: {
            compress: shouldCompress,
            forceCompress: storyType === "video" && shouldCompress,
            trim: trimRange,
            purpose: "story"
        },
        duration: trimRange ? trimRange.end - trimRange.start : 0,
        file: file || null,
        fileName: file?.name || "Text Story",
        fileType: file?.type || "",
        originalSize: file?.size || 0,
        prepared: null,
        compressDone: !shouldCompress,
        chunkState: null,
        media: null,
        stage: "queued",
        retryable: true,
        error: "",
        createdAt: Date.now()
    };

    const previewUrl = safeObjectUrl(file);
    const entry = makeEntry(job, previewUrl);
    entries.set(id, entry);

    playSound("send");
    syncAuthMeta();
    persist(job);
    registerBackgroundSync();
    emit();
    pump();
    return id;
};

export const retryUpload = id => {
    const entry = entries.get(id);
    if (!entry || entry.stage !== "failed") return;
    entry.cancelled = false;
    entry.job.error = "";
    entry.job.stage = entry.job.media ? "sending" : "queued";
    syncAuthMeta();
    persist(entry.job);
    registerBackgroundSync();
    if (entry.job.kind !== "story") {
        store.dispatch(
            markMessageRetrying({
                conversationId: entry.job.conversationId,
                clientMsgId: id
            })
        );
    }
    setStage(entry, "queued", { error: "", pct: 0, info: null });
    pump();
};

export const cancelUpload = id => {
    const entry = entries.get(id);
    if (!entry) return;
    entry.cancelled = true;
    try {
        entry.compressCtrl?.abort();
        entry.ctrl?.abort();
    } catch {
        /* ignore */
    }
    entries.delete(id);
    dbDelete(id);
    revoke(entry.previewUrl);
    if (entry.job.kind !== "story") {
        store.dispatch(
            removeLocalMessage({
                conversationId: entry.job.conversationId,
                clientMsgId: id
            })
        );
    }
    emit();
};

// "Send original" while a chat video is compressing:
// Strict rule — skipping compression to upload the original file is only allowed if video < 25 MB.
export const skipCompression = id => {
    const entry = entries.get(id);
    if (!entry?.compressCtrl) return;
    if (entry.job.kind === "story") return;
    if (Number(entry.job.originalSize || 0) >= SEND_ORIGINAL_MAX_BYTES) return;
    entry.compressCtrl.abort();
};

// On app startup (when logged in): resume previously unfinished chat and story uploads
let started = false;
export const startOutbox = async () => {
    const me = store.getState().auth.user;
    if (!me?._id || started) return;
    started = true;
    syncAuthMeta();
    prewarmUploadSignature("chat");
    prewarmUploadSignature("story");

    try {
        navigator.storage?.persist?.();
    } catch {
        /* ignore */
    }

    const saved = await dbAll();
    for (const job of saved) {
        if (!job?.id) continue;
        // All jobs except text stories must have a file or media
        const isTextStory = job.kind === "story" && job.storyType === "text";
        if (!isTextStory && !job.file && !job.media) {
            dbDelete(job.id);
            continue;
        }
        // Remove jobs belonging to another user (previous login)
        if (String(job.userId) !== String(me._id)) {
            dbDelete(job.id);
            continue;
        }
        if (entries.has(job.id)) continue;

        const previewUrl = safeObjectUrl(job.file);
        const entry = makeEntry(job, previewUrl);
        entries.set(job.id, entry);

        if (job.kind !== "story") {
            store.dispatch(addOptimisticMessage(buildOptimistic(job, previewUrl)));
            if (entry.stage === "failed") {
                store.dispatch(
                    markMessageFailed({
                        conversationId: job.conversationId,
                        clientMsgId: job.id,
                        error: job.error || "SEND_FAILED"
                    })
                );
            }
        }
    }
    emit();
    pump();
};

// Cancel and clear everything on logout (so another user's files/tokens don't remain)
export const resetOutbox = async () => {
    started = false;
    for (const entry of entries.values()) {
        entry.cancelled = true;
        try {
            entry.compressCtrl?.abort();
            entry.ctrl?.abort();
        } catch {
            /* ignore */
        }
        revoke(entry.previewUrl);
    }
    entries.clear();
    clearSignatureCache();
    await Promise.all([dbClearJobs(), dbClearMeta()]);
    emit();
};

export const hasActiveUploads = () => [...entries.values()].some(e => ACTIVE_STAGES.has(e.stage));

// Background sync and retry on reconnect / app foreground / tab close
if (typeof window !== "undefined") {
    const nudge = () => {
        syncAuthMeta();
        // Auto-retry transiently failed jobs when back online
        if (isOnline()) {
            let revived = false;
            for (const entry of entries.values()) {
                if (entry.stage === "failed" && entry.job.retryable !== false) {
                    entry.job.error = "";
                    entry.job.stage = entry.job.media ? "sending" : "queued";
                    persist(entry.job);
                    if (entry.job.kind !== "story") {
                        store.dispatch(
                            markMessageRetrying({
                                conversationId: entry.job.conversationId,
                                clientMsgId: entry.job.id
                            })
                        );
                    }
                    entry.stage = "queued";
                    entry.error = "";
                    revived = true;
                }
            }
            if (revived) emit();
        }
        if (entries.size) pump();
    };

    window.addEventListener("online", nudge);
    window.addEventListener("sync:socket-connect", nudge);
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") nudge();
    });

    // Ask Service Worker to finish work in the background when the user closes the tab or leaves the page
    const onPageExit = () => {
        if (!hasActiveUploads()) return;
        syncAuthMeta();
        registerBackgroundSync();
        notifySwBackgroundTakeover();
    };
    window.addEventListener("pagehide", onPageExit);
    window.addEventListener("beforeunload", onPageExit);

    // Immediately update UI when Service Worker completes a job in the background
    if ("serviceWorker" in navigator) {
        navigator.serviceWorker.addEventListener("message", event => {
            const msg = event.data;
            if (!msg || msg.type !== "SYNC_OUTBOX_DONE" || !msg.id) return;
            const entry = entries.get(msg.id);
            if (entry) {
                entry.cancelled = true;
                try {
                    entry.compressCtrl?.abort();
                    entry.ctrl?.abort();
                } catch {
                    /* ignore */
                }
                entries.delete(msg.id);
                revoke(entry.previewUrl);
                emit();
            }
            if (msg.kind === "story") {
                store.dispatch(fetchStories());
            } else if (msg.message) {
                store.dispatch(
                    confirmMessageSent({ clientMsgId: msg.id, message: msg.message })
                );
            }
        });
    }
}
