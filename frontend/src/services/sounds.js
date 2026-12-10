// Sync's custom sounds: no audio files, all synthesized with Web Audio API.
// Keeps bundle size down, avoids copyright issues, and gives Sync its own signature tones.
//
// 3 reliability rules (fixes the issue where voice recording sounds play inconsistently):
//  1. Heavy sounds (pluck/swoosh/thump) are pre-rendered into buffers ahead of time.
//     At playback time there's no math loop—just a BufferSource start—so no UI blocking or lag.
//  2. Opening the mic/running the recorder causes mobile AudioContext to become suspended/interrupted.
//     So before playing we ensure context is "running"; if not, resume, and if that fails, create a new context.
//     Stale delayed sounds are dropped so audio never plays at the wrong moment.
//  3. Recording sounds are not gated by debounce, so rapid pause/play taps play every time.

const STORAGE_KEY = "sync-sounds";

let ctx = null;
let enabled = true;
try {
    enabled = localStorage.getItem(STORAGE_KEY) !== "off";
} catch {
    enabled = true;
}

const AudioCtxClass =
    typeof window !== "undefined"
        ? window.AudioContext || window.webkitAudioContext
        : null;

// Max wait for resume; if delayed longer, skip playing the sound
const RESUME_TIMEOUT_MS = 280;
const MAX_STALE_MS = 450;

const isRunning = c => c && c.state === "running";

const createCtx = () => {
    if (!AudioCtxClass) return null;
    try {
        const c = new AudioCtxClass({ latencyHint: "interactive" });
        // Auto-attempt to resume if paused for any reason (phone call, mic open, tab backgrounded)
        c.onstatechange = () => {
            if (c === ctx && (c.state === "suspended" || c.state === "interrupted")) {
                c.resume().catch(() => {});
            }
        };
        return c;
    } catch {
        try {
            return new AudioCtxClass();
        } catch {
            return null;
        }
    }
};

const getCtx = () => {
    if (!ctx || ctx.state === "closed") ctx = createCtx();
    if (ctx && !isRunning(ctx)) ctx.resume().catch(() => {});
    return ctx;
};

// Share the same context with the recording waveform (a second AudioContext cuts off sound on mobile)
export const getSharedAudioContext = () => getCtx();

export const resumeAudio = () => {
    const c = getCtx();
    return c ? c.resume().catch(() => {}) : Promise.resolve();
};

// Ensure context reaches "running" — waits at most RESUME_TIMEOUT_MS
const waitRunning = c =>
    new Promise(resolve => {
        if (isRunning(c)) return resolve(true);
        let done = false;
        const finish = ok => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            resolve(ok);
        };
        const timer = setTimeout(() => finish(isRunning(c)), RESUME_TIMEOUT_MS);
        try {
            c.resume().then(() => finish(isRunning(c)), () => finish(false));
        } catch {
            finish(false);
        }
    });

// Browsers block audio before first touch/click, so unlock on the user's first gesture.
// Keep listener attached until context is truly "running" (can fail on first attempt on iOS).
const UNLOCK_EVENTS = ["pointerdown", "touchstart", "touchend", "click", "keydown"];
if (typeof window !== "undefined") {
    const unlock = () => {
        const c = getCtx();
        if (!c) return;
        try {
            // Playing 1 silent frame fully unlocks iOS audio
            const s = c.createBufferSource();
            s.buffer = c.createBuffer(1, 1, c.sampleRate);
            s.connect(c.destination);
            s.start(0);
        } catch {
            // ignore
        }
        prewarm();
        c.resume()
            .then(() => {
                if (isRunning(c)) {
                    UNLOCK_EVENTS.forEach(ev => window.removeEventListener(ev, unlock, true));
                }
            })
            .catch(() => {});
    };
    UNLOCK_EVENTS.forEach(ev =>
        window.addEventListener(ev, unlock, { passive: true, capture: true })
    );
    // Resume when returning to the tab or when phone audio is restored
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible" && ctx && !isRunning(ctx)) {
            ctx.resume().catch(() => {});
        }
    });
}

// ---------------- Lightweight (oscillator) sounds: run on audio thread, negligible CPU ----------------

// Single note: frequency, start time, duration, wave type, volume, optional pitch slide
const note = (
    c,
    { freq, at = 0, dur = 0.2, type = "sine", gain = 0.16, slideTo = null }
) => {
    const t0 = c.currentTime + at;
    const osc = c.createOscillator();
    const amp = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
};

// Bell-like note: fundamental tone + slightly higher harmonic
const bell = (c, freq, at, dur, gain) => {
    note(c, { freq, at, dur, type: "sine", gain });
    note(c, { freq: freq * 2.01, at, dur: dur * 0.6, type: "sine", gain: gain * 0.35 });
};

// ---------------- Hand-crafted math-synthesized sounds (sin · cos · tan) ----------------
// Each sample is computed directly from formulas. Generated once and cached.
const TWO_PI = Math.PI * 2;

// Soft saturation via tan: adds warmth without harsh clipping, output in -1..1
const TAN_K = 0.85;
const TAN_NORM = Math.tan(TAN_K);
const softTan = x => Math.tan(Math.max(-1, Math.min(1, x)) * TAN_K) / TAN_NORM;

// Renders a layer: optional echo adds feedback delay (like a small room reverb)
const renderLayer = (rate, { dur, gain = 0.2, fn, echo = 0, echoFb = 0.3 }) => {
    const n = Math.max(1, Math.floor(dur * rate));
    const data = new Float32Array(n);
    for (let i = 0; i < n; i += 1) data[i] = fn(i / rate, i / n);
    if (echo > 0) {
        const d = Math.floor(echo * rate);
        for (let i = d; i < n; i += 1) data[i] += data[i - d] * echoFb;
    }
    const amp = gain * 1.8;
    for (let i = 0; i < n; i += 1) data[i] = softTan(data[i]) * amp;
    return data;
};

// Glass/marimba-like "pluck": FM synth. sin carrier with cos-phase modulator,
// modulation index decays quickly for a crisp attack that softens as it fades.
const pluck = ({ f, at = 0, dur = 0.3, gain = 0.22, idx = 2.4, ratio = 2, decay = 8, echo = 0.085 }) => ({
    at,
    dur,
    gain,
    echo,
    echoFb: 0.32,
    fn: t => {
        const attack = Math.min(1, t / 0.004);
        const amp = attack * Math.exp(-t * decay);
        const mod = idx * Math.exp(-t * decay * 1.6);
        const m = Math.cos(TWO_PI * f * ratio * t);
        return (
            (Math.sin(TWO_PI * f * t + mod * m) + 0.18 * Math.sin(TWO_PI * f * 3 * t)) * amp
        );
    }
});

// Airy "whoosh": sin-hash noise -> state-variable band-pass filter, center frequency sweeps hi -> lo
const swoosh = rate => ({ dur = 0.28, at = 0, gain = 0.2, from = 5200, to = 500 }) => {
    let low = 0;
    let band = 0;
    return {
        at,
        dur,
        gain,
        fn: (t, p) => {
            const h = Math.sin(t * 12.9898 * 43758.5453) * 43758.5453;
            const noise = (h - Math.floor(h)) * 2 - 1;
            const fc = from * Math.pow(to / from, p);
            const f = 2 * Math.sin((Math.PI * fc) / rate);
            const high = noise - low - 0.45 * band;
            band += f * high;
            low += f * band;
            const env = Math.sin(Math.PI * Math.pow(p, 0.7)) * Math.cos((p * Math.PI) / 2);
            return band * 1.6 * env;
        }
    };
};

// Low round "thump": sin frequency drops rapidly
const thump = ({ at = 0, dur = 0.16, gain = 0.3, f0 = 170, f1 = 55 }) => ({
    at,
    dur,
    gain,
    fn: (t, p) => {
        const ph = TWO_PI * (f0 * t + ((f1 - f0) * t * t) / (2 * dur));
        return Math.sin(ph) * Math.exp(-p * 5.5) * Math.min(1, t / 0.003);
    }
});

// Mixes multiple layers into a single buffer
const mixLayers = (rate, layers) => {
    const rendered = layers.map(l => ({
        offset: Math.floor((l.at || 0) * rate),
        data: renderLayer(rate, l)
    }));
    const total = rendered.reduce((m, r) => Math.max(m, r.offset + r.data.length), 1);
    const out = new Float32Array(total);
    rendered.forEach(({ offset, data }) => {
        for (let i = 0; i < data.length; i += 1) out[offset + i] += data[i];
    });
    return out;
};

// buf: pre-rendered buffer sound · osc: oscillator sound
const buf = layersFn => ({ layersFn });
const osc = play => ({ play });

const SOUNDS = {
    // Voice record start: two bright ascending notes (E5 -> B5)
    recStart: buf(() => [
        pluck({ f: 659.25, dur: 0.22, gain: 0.2, decay: 11 }),
        pluck({ f: 987.77, at: 0.07, dur: 0.26, gain: 0.2, decay: 10 })
    ]),
    // pause: two soft descending notes (G5 -> D5), round and calm
    recPause: buf(() => [
        pluck({ f: 783.99, dur: 0.24, gain: 0.22, idx: 1.4, ratio: 1, decay: 9 }),
        pluck({ f: 587.33, at: 0.1, dur: 0.3, gain: 0.22, idx: 1.2, ratio: 1, decay: 8 })
    ]),
    // play/resume: fast three-note ascending arpeggio (D5 -> A5 -> D6), bright
    recPlay: buf(() => [
        pluck({ f: 587.33, dur: 0.2, gain: 0.19, idx: 2.8, decay: 11 }),
        pluck({ f: 880, at: 0.065, dur: 0.22, gain: 0.19, idx: 2.8, decay: 11 }),
        pluck({ f: 1174.66, at: 0.13, dur: 0.3, gain: 0.2, idx: 2.8, decay: 9 })
    ]),
    // delete: airy whoosh + two descending notes + low thump at the end
    recDelete: buf(rate => [
        swoosh(rate)({ dur: 0.3, gain: 0.22 }),
        pluck({ f: 523.25, at: 0.04, dur: 0.22, gain: 0.16, idx: 1.6, ratio: 1, decay: 12, echo: 0 }),
        pluck({ f: 349.23, at: 0.13, dur: 0.24, gain: 0.16, idx: 1.6, ratio: 1, decay: 12, echo: 0 }),
        thump({ at: 0.24, gain: 0.3 })
    ]),
    // Message sent: short rising "pop"
    send: osc(c => {
        note(c, { freq: 420, slideTo: 760, dur: 0.11, type: "sine", gain: 0.15 });
        note(c, { freq: 1180, at: 0.07, dur: 0.06, type: "triangle", gain: 0.05 });
    }),
    // Message received in active chat: soft two-note bell
    receive: osc(c => {
        bell(c, 659, 0, 0.16, 0.13);
        bell(c, 988, 0.1, 0.24, 0.12);
    }),
    // Message received in another chat/background: short four-note chime
    notify: osc(c => {
        [523, 659, 784, 1047].forEach((f, i) => bell(c, f, i * 0.085, 0.28, 0.12));
    }),
    // Send failed: two low descending tones
    error: osc(c => {
        note(c, { freq: 247, dur: 0.16, type: "triangle", gain: 0.12 });
        note(c, { freq: 185, at: 0.14, dur: 0.24, type: "triangle", gain: 0.12 });
    }),
    // Upload complete: quick rising "ding"
    done: osc(c => {
        bell(c, 880, 0, 0.14, 0.12);
        bell(c, 1320, 0.08, 0.26, 0.12);
    })
};

// ---------------- Buffer cache ----------------
// Float32Arrays are generated once per sampleRate; AudioBuffer works on any context.
const PRELOAD_RATE = 44100;
const bufferCache = {};

const getBuffer = (c, name) => {
    const def = SOUNDS[name];
    if (!def || !def.layersFn) return null;
    if (!bufferCache[name]) {
        const rate = c.sampleRate || PRELOAD_RATE;
        const samples = mixLayers(rate, def.layersFn(rate));
        const ab = c.createBuffer(1, samples.length, rate);
        ab.getChannelData(0).set(samples);
        bufferCache[name] = ab;
    }
    return bufferCache[name];
};

// Built one at a time during idle periods so no frame is blocked
let prewarmStarted = false;
function prewarm() {
    if (prewarmStarted || !ctx) return;
    prewarmStarted = true;
    const names = Object.keys(SOUNDS).filter(n => SOUNDS[n].layersFn);
    const step = () => {
        const name = names.shift();
        if (!name) return;
        try {
            if (ctx && ctx.state !== "closed") getBuffer(ctx, name);
            getAudioPool(name);
        } catch {
            // Will retry later on playback
        }
        schedule(step);
    };
    const schedule = fn =>
        typeof requestIdleCallback === "function"
            ? requestIdleCallback(fn, { timeout: 400 })
            : setTimeout(fn, 30);
    schedule(step);
}

// ---------------- Guaranteed-playback fallback: HTMLAudio + WAV ----------------
// Opening the mic on mobile (especially Android WebView) suspends AudioContext, and resuming can be slow or fail.
// Sounds would be lost then. So when context isn't "running", play the same sound as a pre-built WAV
// via <audio> — requires no AudioContext, so it plays immediately.
const toWavBlobUrl = (samples, rate) => {
    const n = samples.length;
    const bytes = new ArrayBuffer(44 + n * 2);
    const v = new DataView(bytes);
    const str = (o, t) => [...t].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
    str(0, "RIFF");
    v.setUint32(4, 36 + n * 2, true);
    str(8, "WAVE");
    str(12, "fmt ");
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);
    v.setUint16(22, 1, true);
    v.setUint32(24, rate, true);
    v.setUint32(28, rate * 2, true);
    v.setUint16(32, 2, true);
    v.setUint16(34, 16, true);
    str(36, "data");
    v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i += 1) {
        const x = Math.max(-1, Math.min(1, samples[i]));
        v.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true);
    }
    return URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
};

const POOL = 2; // Rapid consecutive taps can overlap playback
const audioPool = {};

const getAudioPool = name => {
    const def = SOUNDS[name];
    if (!def || !def.layersFn || typeof Audio === "undefined") return null;
    if (!audioPool[name]) {
        const url = toWavBlobUrl(mixLayers(PRELOAD_RATE, def.layersFn(PRELOAD_RATE)), PRELOAD_RATE);
        const els = [];
        for (let i = 0; i < POOL; i += 1) {
            const el = new Audio(url);
            el.preload = "auto";
            el.volume = 1;
            try {
                el.load();
            } catch {
                // ignore
            }
            els.push(el);
        }
        audioPool[name] = { els, next: 0 };
    }
    return audioPool[name];
};

const playFallback = name => {
    try {
        const pool = getAudioPool(name);
        if (!pool) return false;
        const el = pool.els[pool.next];
        pool.next = (pool.next + 1) % pool.els.length;
        try {
            el.currentTime = 0;
        } catch {
            // Metadata not loaded yet — fine, will play from the beginning
        }
        const p = el.play();
        if (p && p.catch) p.catch(() => {});
        return true;
    } catch {
        return false;
    }
};

const startSound = (c, name) => {
    const def = SOUNDS[name];
    if (def.play) {
        def.play(c);
        return;
    }
    const ab = getBuffer(c, name);
    if (!ab) return;
    const src = c.createBufferSource();
    src.buffer = ab;
    src.connect(c.destination);
    src.start(0);
};

// Minimum interval for message sounds to avoid overwhelming audio when many messages arrive at once.
// Almost no cooldown for recording sounds so rapid pause/play taps play every time.
const MIN_GAP = { recStart: 60, recPause: 60, recPlay: 60, recDelete: 60 };
const DEFAULT_GAP = 220;
const lastPlayed = {};

const rebuildCtx = () => {
    const old = ctx;
    ctx = null;
    if (old && old.state !== "closed") old.close().catch(() => {});
    return getCtx();
};

// ---------------- Recording sounds: native (SoundPool) -> ogg file -> synth ----------------
// 1) On APK, native Android sound like notifications (SyncNativeNotif.playSound): doesn't depend on WebView's
//    audio mode/mic, so it always plays even while recording. (Requires a newer APK)
// 2) On older APK/browsers: preloaded /sounds/*.ogg files via <audio>.
// 3) If files are missing/unplayable: fallback to Web Audio synth (playSynth below).
const FILE_SOUNDS = {
    recStart: "rec_start",
    recPause: "rec_pause",
    recPlay: "rec_play",
    recDelete: "rec_delete"
};
const filePool = {};

const getFilePool = name => {
    if (typeof Audio === "undefined") return null;
    if (filePool[name] === undefined) {
        try {
            const els = [];
            for (let i = 0; i < POOL; i += 1) {
                const el = new Audio(`/sounds/${FILE_SOUNDS[name]}.ogg`);
                el.preload = "auto";
                el.addEventListener("error", () => {
                    filePool[name] = null; // File failed to load -> use synth from now on
                });
                el.load();
                els.push(el);
            }
            filePool[name] = { els, next: 0 };
        } catch {
            filePool[name] = null;
        }
    }
    return filePool[name];
};

// Only one recording sound at a time: starting a new one stops the previous (e.g., unfinished start sound),
// so rapid start->delete taps don't overlap messily.
const stopFileSounds = except => {
    Object.keys(filePool).forEach(k => {
        if (k === except || !filePool[k]) return;
        filePool[k].els.forEach(el => {
            try {
                if (!el.paused) el.pause();
            } catch {
                // ignore
            }
        });
    });
};

export const hasNativeSound = () => {
    try {
        return Boolean(
            typeof window !== "undefined" &&
            window.SyncNativeNotif &&
            typeof window.SyncNativeNotif.playSound === "function"
        );
    } catch {
        return false;
    }
};

const playNative = name => {
    try {
        const b = typeof window !== "undefined" ? window.SyncNativeNotif : null;
        if (b && typeof b.playSound === "function") {
            b.playSound(FILE_SOUNDS[name]);
            return true;
        }
    } catch {
        // Fall through to next step if native fails
    }
    return false;
};

const playFile = (name, onFail) => {
    const pool = getFilePool(name);
    if (!pool) return false;
    stopFileSounds(name);
    try {
        const el = pool.els[pool.next];
        pool.next = (pool.next + 1) % pool.els.length;
        try {
            el.currentTime = 0;
        } catch {
            // ignore
        }
        const p = el.play();
        if (p && p.catch) p.catch(() => onFail());
        return true;
    } catch {
        return false;
    }
};

// Preload files on startup to avoid delay on first play
if (typeof window !== "undefined") {
    setTimeout(() => {
        if (!window.SyncNativeNotif || typeof window.SyncNativeNotif.playSound !== "function") {
            Object.keys(FILE_SOUNDS).forEach(getFilePool);
        }
    }, 1500);
}

export const playSound = name => {
    if (!enabled || !SOUNDS[name]) return;
    const requestedAt = performance.now();
    const gap = MIN_GAP[name] ?? DEFAULT_GAP;
    if (lastPlayed[name] && requestedAt - lastPlayed[name] < gap) return;
    lastPlayed[name] = requestedAt;

    if (FILE_SOUNDS[name]) {
        if (playNative(name)) return;
        if (playFile(name, () => playSynth(name, requestedAt))) return;
    }
    playSynth(name, requestedAt);
};

const playSynth = (name, requestedAt) => {
    let c = getCtx();
    if (!c) return;

    const fire = target => {
        // Drop stale delayed sound: better silent than playing at the wrong moment
        if (performance.now() - requestedAt > MAX_STALE_MS) return;
        try {
            startSound(target, name);
        } catch {
            // App shouldn't crash if sound playback fails
        }
    };

    // Normal path: context is running -> play immediately (no async delay)
    if (isRunning(c)) {
        fire(c);
        return;
    }

    // Context suspended due to mic/recorder: play immediately via fallback (<audio>) without waiting,
    // while attempting to resume context in the background for next time
    if (SOUNDS[name].layersFn && playFallback(name)) {
        waitRunning(c).then(ok => {
            if (!ok) rebuildCtx();
        });
        return;
    }

    // Oscillator sound: resume and play; if that fails (e.g., iOS "interrupted"), create a new context and retry
    waitRunning(c).then(ok => {
        if (ok) return fire(c);
        const fresh = rebuildCtx();
        if (!fresh) return;
        waitRunning(fresh).then(ok2 => {
            if (ok2) fire(fresh);
        });
    });
};

export const isSoundEnabled = () => enabled;

export const setSoundEnabled = value => {
    enabled = Boolean(value);
    try {
        localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off");
    } catch {
        // If storage is disabled, persists only for this session
    }
    if (enabled) playSound("done");
};
