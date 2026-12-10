// Smoothly compress chat and story videos on-device before upload (WhatsApp-style, without frame drops or lag).
//
// How it works: native browser <video> + canvas + MediaRecorder with zero extra libraries.
// To prevent frame drops and lag:
//   - Light resolution (starting at 480p), medium smoothing + desynchronized canvas so mobile GPU/CPU can easily hold 30fps
//   - captureStream(30) (fixed CFR clock) and zero frame drops for ≤30fps videos (only downsample to 30fps when >40fps)
//   - Prefer fast hardware H.264 / VP8 codecs over slow software VP9
//   - Keep compression running smoothly in the background (tab hidden / app minimized) using an in-DOM video + silent AudioContext
//     + Web Worker 30fps timer
//
// Rule: on any failure (unsupported codec, user clicks "Send original", etc.) or if the result is not
// smaller than the original, return the original file. Never throws or blocks upload.
//
// Trim: when trim = { start, end } (in seconds) is passed, only that segment is encoded (WhatsApp-style video trimming).
// With trim, encode regardless of how small the file is; if trimming fails, throw an error instead of returning the untrimmed original,
// because posting the full video instead of the user's selected clip would be wrong.
//
// onProgress(pct, { current, duration }): pct is 0–99 (with decimals), current/duration in seconds (relative to the trimmed segment when trimming)
// signal (AbortSignal): aborting stops compression and returns the original file

// Leave very small original files untouched (re-encoding would only degrade quality)
const SKIP_BELOW_BYTES = 1.2 * 1024 * 1024;
// Upload limit is 25 MB; target 19 MB to stay safely under it
const TARGET_OUTPUT_BYTES = 19 * 1024 * 1024;
const HARD_LIMIT_BYTES = 25 * 1024 * 1024;
const SAFE_LIMIT_BYTES = 23 * 1024 * 1024;
// Max retry attempts at a lower bitrate if the output exceeds the size limit
const MAX_RETRIES = 2;
const AUDIO_BPS = 96 * 1000;
const TARGET_FPS = 30;
// Videos longer than this take too long to compress, so send the original
const MAX_COMPRESS_SECONDS = 10 * 60;
// Max selectable duration for a story (2 minutes). No limit on source video length — a 2-minute segment is trimmed from it
export const STORY_VIDEO_MAX_SECONDS = 120;
// Max selectable trim duration in chat (matches compression limit: 10 minutes)
export const CHAT_VIDEO_MAX_SECONDS = MAX_COMPRESS_SECONDS;
// Minimum selectable trim duration
export const TRIM_MIN_SECONDS = 1;

// Light resolution + steady bitrate: slightly lower quality, but completely smooth frames (no lag or frame drops)
const TIERS = [
    { side: 854, bps: 1_350_000 }, // 480p — crisp on phones, very fast encoding
    { side: 640, bps: 850_000 },   // 360p — very smooth for medium/long videos
    { side: 480, bps: 520_000 },   // To fit long videos under 25 MB
    { side: 360, bps: 320_000 }
];

// Fast hardware H.264 and VP8 first; slow software VP9 last (VP9 drops frames on mobile)
const pickRecorderType = () => {
    if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) return null;
    const candidates = [
        ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "mp4"],
        ["video/mp4;codecs=avc1,mp4a.40.2", "mp4"],
        ["video/mp4", "mp4"],
        ["video/webm;codecs=h264,opus", "webm"],
        ["video/webm;codecs=vp8,opus", "webm"],
        ["video/webm;codecs=vp8", "webm"],
        ["video/webm", "webm"],
        ["video/webm;codecs=vp9,opus", "webm"]
    ];
    for (const [mime, ext] of candidates) {
        try {
            if (MediaRecorder.isTypeSupported(mime)) {
                return { mime, ext, baseMime: mime.split(";")[0] };
            }
        } catch {
            /* Try next */
        }
    }
    return null;
};

// Whether video trimming (encoding) is supported in this browser/WebView; if not, UI hides the trim editor
export const canTrimVideo = () => {
    try {
        if (typeof document === "undefined") return false;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        return Boolean(
            pickRecorderType() &&
                AudioCtx &&
                typeof HTMLCanvasElement !== "undefined" &&
                typeof HTMLCanvasElement.prototype.captureStream === "function"
        );
    } catch {
        return false;
    }
};

const even = n => Math.max(2, Math.round(n / 2) * 2);

// When scale < 1, reduce the bitrate budget (used when retrying after exceeding the size limit)
export const pickVideoProfile = (width, height, duration, budgetScale = 1) => {
    const longSide = Math.max(width, height);
    const budgetBps = ((TARGET_OUTPUT_BYTES * 8) / Math.max(duration, 1) - AUDIO_BPS) * budgetScale;

    const tier = TIERS.find(t => t.bps <= budgetBps) || TIERS[TIERS.length - 1];
    const videoBps = Math.max(180_000, Math.min(tier.bps, budgetBps));
    const side = Math.min(tier.side, longSide); // Never upscale
    const scale = side / longSide;
    return {
        width: even(width * scale),
        height: even(height * scale),
        videoBps: Math.round(videoBps),
        tierSide: tier.side
    };
};

// Inline Web Worker timer to keep drawing frames at 30fps even in background tabs
// (Main-thread setInterval/rAF throttles down to 1fps in the background; Worker timers do not)
const createBgTimer = (intervalMs, onTick) => {
    let worker = null;
    let workerUrl = "";
    let fallbackId = null;
    try {
        if (typeof Worker !== "undefined" && typeof Blob !== "undefined") {
            const code =
                "let id=null;onmessage=e=>{if(id){clearInterval(id);id=null;}if(e.data>0){id=setInterval(()=>postMessage(0),e.data);}};";
            workerUrl = URL.createObjectURL(new Blob([code], { type: "application/javascript" }));
            worker = new Worker(workerUrl);
            worker.onmessage = onTick;
            worker.postMessage(intervalMs);
            return () => {
                try {
                    worker.postMessage(0);
                    worker.terminate();
                } catch {
                    /* ignore */
                }
                if (workerUrl) URL.revokeObjectURL(workerUrl);
            };
        }
    } catch {
        /* Fall back to setInterval if blocked by CSP or unsupported */
    }
    fallbackId = setInterval(onTick, intervalMs);
    return () => clearInterval(fallbackId);
};

const waitForEvent = (target, okEvent, timeoutMs) =>
    new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            cleanup();
            reject(new Error("timeout"));
        }, timeoutMs);
        const onOk = () => {
            cleanup();
            resolve();
        };
        const onErr = () => {
            cleanup();
            reject(new Error("media error"));
        };
        const cleanup = () => {
            clearTimeout(timer);
            target.removeEventListener(okEvent, onOk);
            target.removeEventListener("error", onErr);
        };
        target.addEventListener(okEvent, onOk);
        target.addEventListener("error", onErr);
    });

// AudioContext.resume() can hang indefinitely when blocked, so wait with a timeout
const resumeWithTimeout = async (ctx, ms) => {
    try {
        await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, ms))]);
    } catch {
        /* State is checked below */
    }
};

// Single compression pass. Returns File on success/failure, or { retryScale } if the output is projected to exceed the size limit
const compressOnce = async (
    file,
    { onProgress, signal, scale = 1, retry = 0, force = false, trim = null } = {}
) => {
    let objectUrl = "";
    let video = null;
    let audioCtx = null;
    let recorder = null;
    let stream = null;
    let watchdog = null;
    let hardTimer = null;
    let stopBgTimer = null;
    let onVisibility = null;
    let onAbort = null;

    const release = () => {
        clearInterval(watchdog);
        clearTimeout(hardTimer);
        if (stopBgTimer) {
            stopBgTimer();
            stopBgTimer = null;
        }
        if (onVisibility) document.removeEventListener("visibilitychange", onVisibility);
        if (onAbort && signal) signal.removeEventListener("abort", onAbort);
        try {
            if (recorder && recorder.state !== "inactive") recorder.stop();
        } catch {
            /* ignore */
        }
        try {
            stream?.getTracks().forEach(t => t.stop());
        } catch {
            /* ignore */
        }
        try {
            audioCtx?.close();
        } catch {
            /* ignore */
        }
        if (video) {
            try {
                video.pause();
            } catch {
                /* ignore */
            }
            video.removeAttribute("src");
            try {
                video.load();
            } catch {
                /* ignore */
            }
            try {
                video.remove();
            } catch {
                /* ignore */
            }
        }
        if (objectUrl) URL.revokeObjectURL(objectUrl);
    };

    try {
        if (!file || typeof document === "undefined") return file;
        if (!force && file.size < SKIP_BELOW_BYTES) return file;
        if (signal?.aborted) return file;

        const rec = pickRecorderType();
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!rec || !AudioCtx || typeof HTMLCanvasElement.prototype.captureStream !== "function") {
            return file;
        }

        let failed = null;
        const failNow = reason => {
            if (!failed) failed = new Error(reason);
        };
        if (signal) {
            onAbort = () => failNow("skipped");
            signal.addEventListener("abort", onAbort, { once: true });
        }

        objectUrl = URL.createObjectURL(file);
        video = document.createElement("video");
        video.preload = "auto";
        video.playsInline = true;
        video.setAttribute("playsinline", "");
        video.setAttribute("webkit-playsinline", "");
        video.setAttribute("aria-hidden", "true");
        // Keeping it attached to the DOM (invisible 1×1px) prevents the browser from suspending the video decoder in the background
        video.style.cssText =
            "position:fixed;top:-2px;left:-2px;width:1px;height:1px;opacity:0.001;pointer-events:none;z-index:-1;";
        if (document.body) document.body.appendChild(video);
        video.src = objectUrl;

        // ---- Audio: route directly to recorder without speaker playback + silent keep-alive ----
        // Connecting silentGain(0) → destination keeps media alive in Chrome/WebView background tabs
        audioCtx = new AudioCtx();
        const resumePromise = resumeWithTimeout(audioCtx, 2000);
        const audioSource = audioCtx.createMediaElementSource(video);
        const audioDest = audioCtx.createMediaStreamDestination();
        audioSource.connect(audioDest);
        try {
            const silentGain = audioCtx.createGain();
            silentGain.gain.value = 0;
            audioSource.connect(silentGain);
            silentGain.connect(audioCtx.destination);
        } catch {
            /* Otherwise audioDest alone is sufficient */
        }

        await waitForEvent(video, "loadedmetadata", 15000);
        if (failed) return file;

        const srcW = video.videoWidth;
        const srcH = video.videoHeight;
        const fullDuration = video.duration;
        if (!srcW || !srcH || !Number.isFinite(fullDuration) || fullDuration <= 0) return file;

        // When trimming, encode only [trimStart, trimEnd]; duration = length of trimmed segment
        const trimStart = trim ? Math.min(Math.max(0, Number(trim.start) || 0), fullDuration - 0.2) : 0;
        const trimEnd = trim
            ? Math.min(fullDuration, Math.max(trimStart + 0.2, Number(trim.end) || fullDuration))
            : fullDuration;
        const duration = trim ? trimEnd - trimStart : fullDuration;
        if (duration > MAX_COMPRESS_SECONDS) return file;

        const profile = pickVideoProfile(srcW, srcH, duration, scale);

        // Skip re-encoding if already small and lightweight (unless >25MB, which must be compressed)
        if (retry === 0 && !force && !trim && file.size <= HARD_LIMIT_BYTES) {
            const srcBps = (file.size * 8) / duration;
            const targetTotalBps = profile.videoBps + AUDIO_BPS;
            const alreadySmall =
                Math.max(srcW, srcH) <= profile.tierSide && srcBps <= targetTotalBps * 1.15;
            const wouldNotShrink = srcBps <= targetTotalBps * 0.9;
            if (alreadySmall || wouldNotShrink) return file;
        }

        await resumePromise;
        if (audioCtx.state !== "running") await resumeWithTimeout(audioCtx, 1500);
        if (audioCtx.state !== "running") return file;
        if (failed) return file;

        // ---- Canvas (video): desynchronized + medium smoothing = zero frame drops ----
        const canvas = document.createElement("canvas");
        canvas.width = profile.width;
        canvas.height = profile.height;
        const ctx =
            canvas.getContext("2d", { alpha: false, desynchronized: true }) ||
            canvas.getContext("2d", { alpha: false });
        if (!ctx) return file;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "medium";

        // Steady 30fps CFR stream: avoids the VFR stutter/lag of captureStream(0)+requestFrame
        const canvasStream = canvas.captureStream(TARGET_FPS);
        let lastFrameTime = -1;
        const drawFrame = (forceDraw = false) => {
            if (!video || video.readyState < 2) return;
            const cur = video.currentTime;
            // Avoid drawing the same frame twice (except forceDraw = true for the first/last frame)
            if (!forceDraw && cur === lastFrameTime) return;
            ctx.drawImage(video, 0, 0, profile.width, profile.height);
            lastFrameTime = cur;
        };

        stream = new MediaStream([
            ...canvasStream.getVideoTracks(),
            ...audioDest.stream.getAudioTracks()
        ]);

        const chunks = [];
        let bytes = 0;
        let retryScale = 0;
        recorder = new MediaRecorder(stream, {
            mimeType: rec.mime,
            videoBitsPerSecond: profile.videoBps,
            audioBitsPerSecond: AUDIO_BPS
        });
        recorder.ondataavailable = e => {
            if (e.data && e.data.size > 0) {
                chunks.push(e.data);
                bytes += e.data.size;
            }
        };

        const stopped = new Promise((resolve, reject) => {
            recorder.onstop = resolve;
            recorder.onerror = () => reject(new Error("recorder error"));
        });
        stopped.catch(() => {});

        if (video.readyState < 2) await waitForEvent(video, "loadeddata", 15000);
        if (failed) return file;

        // Seek to the trim start point (before starting the recorder so earlier frames aren't recorded)
        if (trim && trimStart > 0.05) {
            video.currentTime = trimStart;
            await waitForEvent(video, "seeked", 10000);
            if (video.readyState < 2) await waitForEvent(video, "canplay", 10000);
            if (failed) return file;
        }

        let finished = false;
        let pausedByBrowser = false;
        let finishClip = () => {};
        const done = new Promise(resolve => {
            video.onended = () => resolve();
            finishClip = resolve;
        });
        // Stop as soon as the end point is reached (whichever fires first: rVFC / rAF / watchdog / background timer)
        const reachedTrimEnd = t => Boolean(trim) && t >= trimEnd - 0.01;
        video.addEventListener("timeupdate", () => {
            if (reachedTrimEnd(video.currentTime)) finishClip();
        });

        // ---- Smooth frame loop: rVFC/rAF in foreground, Worker 30fps timer in background ----
        // For >40fps (e.g. 60fps) videos, take every 2nd frame; for ≤30fps videos, not a single frame is dropped!
        let lastDrawnMediaTime = -1;
        const HIGH_FPS_GAP = 0.025; // 40fps threshold — 30fps (0.033s) always passes

        if (typeof video.requestVideoFrameCallback === "function") {
            const tick = (_now, meta) => {
                if (finished) return;
                const t = meta?.mediaTime ?? video.currentTime;
                if (reachedTrimEnd(t)) {
                    finishClip();
                    return;
                }
                if (lastDrawnMediaTime < 0 || t - lastDrawnMediaTime >= HIGH_FPS_GAP || t < lastDrawnMediaTime) {
                    drawFrame(true);
                    lastDrawnMediaTime = t;
                }
                video.requestVideoFrameCallback(tick);
            };
            video.requestVideoFrameCallback(tick);
        } else {
            const loop = () => {
                if (finished) return;
                if (reachedTrimEnd(video.currentTime)) {
                    finishClip();
                    return;
                }
                if (!document.hidden) drawFrame(false);
                requestAnimationFrame(loop);
            };
            requestAnimationFrame(loop);
        }

        // When rVFC/rAF pauses in the background, the Worker timer draws new frames to canvas every 33ms
        const syncBgLoop = () => {
            if (finished) return;
            if (document.hidden) {
                if (!stopBgTimer) {
                    stopBgTimer = createBgTimer(Math.round(1000 / TARGET_FPS), () => {
                        if (finished) return;
                        if (reachedTrimEnd(video.currentTime)) {
                            finishClip();
                            return;
                        }
                        if (video.paused && !video.ended && !pausedByBrowser) {
                            video.play().catch(() => {});
                        }
                        drawFrame(false);
                    });
                }
            } else {
                if (stopBgTimer) {
                    stopBgTimer();
                    stopBgTimer = null;
                }
                if (pausedByBrowser) {
                    pausedByBrowser = false;
                    try {
                        if (recorder.state === "paused") recorder.resume();
                        video.play().catch(() => {});
                    } catch {
                        /* ignore */
                    }
                }
            }
        };
        onVisibility = syncBgLoop;
        document.addEventListener("visibilitychange", onVisibility);
        if (document.hidden) syncBgLoop();

        // ---- Progress reporting + safe stall handling ----
        let lastTime = -1;
        let stuckTicks = 0;
        let lastPct = -1;
        const reportPct = () => {
            if (typeof onProgress !== "function") return;
            const current = Math.min(duration, Math.max(0, (video.currentTime || 0) - trimStart));
            const pct = Math.min(99, Math.round((current / duration) * 1000) / 10);
            if (pct !== lastPct) {
                lastPct = pct;
                onProgress(pct, { current, duration, retry });
            }
        };
        if (typeof onProgress === "function") onProgress(0, { current: 0, duration, retry });

        watchdog = setInterval(() => {
            reportPct();

            // If the encoder overshoots bitrate and produces a large file, catch it before halfway and restart at a lower bitrate
            if (reachedTrimEnd(video.currentTime || 0)) finishClip();
            const now = Math.max(0, (video.currentTime || 0) - trimStart);
            if (
                !retryScale &&
                retry < MAX_RETRIES &&
                now >= Math.max(6, duration * 0.08) &&
                now <= duration * 0.55
            ) {
                const projected = (bytes / now) * duration;
                if (projected > SAFE_LIMIT_BYTES) {
                    retryScale = scale * (TARGET_OUTPUT_BYTES / projected) * 0.88;
                    failNow("projected size too big");
                }
            }

            if (video.ended || pausedByBrowser) {
                stuckTicks = 0;
                return;
            }
            if (video.currentTime === lastTime) {
                stuckTicks += 1;
                // If an OS/Safari actually pauses playback in the background, hold off (it will resume on return)
                if (document.hidden && stuckTicks >= 16) {
                    pausedByBrowser = true;
                    stuckTicks = 0;
                    try {
                        video.pause();
                        if (recorder.state === "recording") recorder.pause();
                    } catch {
                        /* ignore */
                    }
                } else if (!document.hidden && stuckTicks >= 24) {
                    failNow("playback stalled"); // If stalled for 6 seconds
                }
            } else {
                stuckTicks = 0;
                lastTime = video.currentTime;
            }
        }, 250);
        hardTimer = setTimeout(() => failNow("timeout"), duration * 3500 + 90000);

        // 2000ms timeslice: fewer GC pauses = no frame drops
        recorder.start(2000);
        drawFrame(true); // Draw first frame to avoid a black frame at the start
        await video.play();

        await new Promise(resolve => {
            const poll = setInterval(() => {
                if (failed) {
                    clearInterval(poll);
                    resolve();
                }
            }, 200);
            done.then(() => {
                clearInterval(poll);
                resolve();
            });
        });
        if (retryScale) return { retryScale };
        if (failed) throw failed;

        // Trimmed segment finished: pause video so audio/frames past the end point aren't recorded
        if (trim) {
            try {
                video.pause();
            } catch {
                /* ignore */
            }
        }
        // Give a brief moment for the final frame and audio tail to flush into the recorder
        drawFrame(true);
        await new Promise(r => setTimeout(r, 250));
        finished = true;
        if (recorder.state !== "inactive") recorder.stop();
        await stopped;

        const blob = new Blob(chunks, { type: rec.baseMime });
        // Retry at a lower bitrate if the final output exceeds the size limit
        if (blob.size > HARD_LIMIT_BYTES && retry < MAX_RETRIES) {
            return { retryScale: scale * (TARGET_OUTPUT_BYTES / blob.size) * 0.88 };
        }
        // Empty/corrupt or not smaller — keep original (except if >25MB, keep whatever smaller output was produced)
        // For trim, always return the trimmed file (even if not smaller); otherwise caller treats returning original as failure
        if (blob.size < 2048) return file;
        if (!trim && blob.size >= file.size * 0.95 && file.size <= HARD_LIMIT_BYTES) {
            return file;
        }

        if (typeof onProgress === "function") onProgress(100, { current: duration, duration, retry });
        const baseName = String(file.name || "video").replace(/\.[^./\\]+$/, "") || "video";
        return new File([blob], `${baseName}.${rec.ext}`, {
            type: rec.baseMime,
            lastModified: Date.now()
        });
    } catch {
        return file;
    } finally {
        release();
    }
};

// Automatically retries at a lower bitrate if output exceeds the 25 MB limit (up to MAX_RETRIES times).
export const compressVideoFile = async (file, { onProgress, signal, force = false, trim = null } = {}) => {
    const hasTrim =
        Boolean(trim) && Number.isFinite(Number(trim.start)) && Number.isFinite(Number(trim.end)) && trim.end > trim.start;
    const effectiveTrim = hasTrim ? { start: Number(trim.start), end: Number(trim.end) } : null;
    // Even small files must be encoded when trimming
    const forceNow = force || hasTrim;

    let scale = 1;
    for (let retry = 0; retry <= MAX_RETRIES; retry += 1) {
        const result = await compressOnce(file, {
            onProgress,
            signal,
            scale,
            retry,
            force: forceNow,
            trim: effectiveTrim
        });
        if (result && result.retryScale) {
            scale = result.retryScale;
            continue;
        }
        // Trimming failed (original file returned): fail instead of posting an untrimmed video (stay silent if aborted)
        if (hasTrim && result === file && !signal?.aborted) {
            throw new Error("Couldn't trim this video. Tap to retry.");
        }
        return result;
    }
    if (hasTrim) throw new Error("Couldn't trim this video. Tap to retry.");
    return file;
};
