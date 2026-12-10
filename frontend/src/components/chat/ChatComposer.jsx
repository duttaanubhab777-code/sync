import React, { useState, useEffect, useRef } from "react";
import { useDispatch } from "react-redux";
import {
    Paperclip,
    Mic,
    Pause,
    Play,
    Send,
    ChevronLeft,
    ChevronUp
} from "lucide-react";
import AttachmentSheet from "./AttachmentSheet.jsx";
import PollIcon from "./PollIcon.jsx";
import VoiceTrash from "./VoiceTrash.jsx";
import { setReplyTo } from "../../store/chatSlice.js";
import { emitTypingStart, emitTypingStop } from "../../services/socket.js";
import { enqueueMediaMessage } from "../../services/outbox.js";
import {
    playSound,
    getSharedAudioContext,
    resumeAudio
} from "../../services/sounds.js";

const VOICE_BAR_COUNT = 40;
const MIN_VOICE_MS = 800;
// Mic hold-to-record: hold threshold in ms and swipe distances for actions
const HOLD_DELAY_MS = 260;
const HOLD_DELETE_PX = 96; // Dragging this far left deletes on release
const HOLD_PAUSE_UP_PX = 56; // Dragging this far up pauses (mic sits on the right edge, so swipe up instead of right)
const HOLD_SLOP_PX = 14; // Moving further than this before hold engages cancels the hold

function formatRecTime(totalSeconds) {
    const m = Math.floor(totalSeconds / 60);
    const sec = totalSeconds % 60;
    return `${m}:${String(sec).padStart(2, "0")}`;
}

// Composer bar (text input + voice recording UI). All recording state (recPhase, holdMode, holdArm,
// recordingSeconds...) lives here so updates only re-render this small component —
// not ChatPage's message list or sidebar.
export default function ChatComposer({
    canSendInActive,
    activeConversationId,
    replyingTo,
    activeIsGroup,
    draftText,
    composerInputRef,
    typingStopTimerRef,
    isTypingSentRef,
    voiceApiRef,
    showAttachSheet,
    setShowAttachSheet,
    setComposerError,
    setShowMicrophoneHelp,
    setShowCreatePoll,
    onTypingChange,
    onSendText,
    onFilesSelected,
    onSendLocation,
    onSendContact
}) {
    const dispatch = useDispatch();
    const uploadingMedia = false; // Uploads no longer block the composer: users can keep typing and sending

    // recPhase: "idle" | "recording" | "paused" | "discarding"
    const [recPhase, setRecPhase] = useState("idle");
    const [recordingSeconds, setRecordingSeconds] = useState(0);
    const isRecording = recPhase !== "idle";
    // hold-to-record: true while finger is held on mic; holdArm = whether left-swipe delete is armed
    const [holdMode, setHoldMode] = useState(false);
    const [holdArm, setHoldArm] = useState(null);
    const [pausedFromHold, setPausedFromHold] = useState(false);
    const holdRef = useRef({
        active: false,
        pointerId: null,
        startX: 0,
        startY: 0,
        dx: 0,
        started: false,
        released: false,
        done: false,
        timer: 0
    });
    const composerBarRef = useRef(null);
    const recStartingRef = useRef(false);
    const voiceActionsRef = useRef({});
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const recordTimerRef = useRef(null);
    const recStreamRef = useRef(null);
    const recAudioCtxRef = useRef(null);
    const recAnalyserRef = useRef(null);
    const recRafRef = useRef(0);
    const recDiscardRef = useRef(false);
    const recElapsedRef = useRef(0);
    const recLastTickRef = useRef(0);
    const recLevelsRef = useRef(new Array(VOICE_BAR_COUNT).fill(0.08));
    const recBarsRef = useRef([]);
    const recDiscardTimerRef = useRef(null);
    const recContextRef = useRef({ conversationId: null, replyingTo: null });

    // Input box auto-expands as text grows (up to ~5 lines), then scrolls internally
    useEffect(() => {
        const el = composerInputRef.current;
        if (!el) return;
        el.style.height = "auto";
        el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
    }, [draftText, isRecording, activeConversationId]);

    // Send heartbeat while recording voice so the other side sees "recording audio..."
    // (the receiver clears it automatically after 4.5 seconds, so re-send every 2.5 seconds)
    useEffect(() => {
        if (recPhase !== "recording" || !activeConversationId) return undefined;
        const convId = activeConversationId;
        if (typingStopTimerRef.current) {
            clearTimeout(typingStopTimerRef.current);
            typingStopTimerRef.current = null;
        }
        isTypingSentRef.current = false;
        emitTypingStart(convId, "recording");
        const timer = setInterval(
            () => emitTypingStart(convId, "recording"),
            2500
        );
        return () => {
            clearInterval(timer);
            emitTypingStop(convId);
        };
    }, [recPhase, activeConversationId]);

    // ---- Voice recording: record → (pause / resume) → Send or Delete ----

    const paintWaveform = () => {
        const bars = recBarsRef.current;
        const levels = recLevelsRef.current;
        for (let i = 0; i < bars.length; i += 1) {
            const el = bars[i];
            if (el) el.style.transform = `scaleY(${Math.max(0.08, levels[i] || 0.08)})`;
        }
    };

    const teardownRecordingResources = () => {
        cancelAnimationFrame(recRafRef.current);
        recRafRef.current = 0;
        clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
        recStreamRef.current?.getTracks().forEach(track => track.stop());
        recStreamRef.current = null;
        recAnalyserRef.current = null;
        // Do not close the shared AudioContext (it is used for sound playback) — only disconnect the mic source
        const source = recAudioCtxRef.current;
        recAudioCtxRef.current = null;
        try { source?.disconnect(); } catch { /* already disconnected */ }
    };

    const startWaveform = stream => {
        recLevelsRef.current = new Array(VOICE_BAR_COUNT).fill(0.08);
        paintWaveform();
        try {
            // Reuse the shared sound AudioContext instead of creating a separate one:
            // running two contexts simultaneously on mobile causes audio to cut out or fail to play during recording
            const ctx = getSharedAudioContext();
            if (ctx) {
                const analyser = ctx.createAnalyser();
                analyser.fftSize = 512;
                const source = ctx.createMediaStreamSource(stream);
                source.connect(analyser);
                recAudioCtxRef.current = source;
                recAnalyserRef.current = analyser;
            }
        } catch {
            recAnalyserRef.current = null;
        }

        const buffer = new Uint8Array(512);
        let lastPush = 0;
        const loop = now => {
            recRafRef.current = requestAnimationFrame(loop);
            const recorder = mediaRecorderRef.current;
            if (!recorder || recorder.state !== "recording") return;
            if (now - lastPush < 70) return;
            lastPush = now;

            let level;
            const analyser = recAnalyserRef.current;
            if (analyser) {
                analyser.getByteTimeDomainData(buffer);
                let sum = 0;
                for (let i = 0; i < buffer.length; i += 1) {
                    const v = (buffer[i] - 128) / 128;
                    sum += v * v;
                }
                level = Math.min(1, Math.sqrt(sum / buffer.length) * 4.2);
            } else {
                level = 0.2 + Math.random() * 0.5;
            }
            const levels = recLevelsRef.current;
            levels.push(level);
            levels.shift();
            paintWaveform();
        };
        recRafRef.current = requestAnimationFrame(loop);
    };

    // Voice messages also go through the background queue (automatically waits and retries if the network drops)
    const uploadAndSendVoice = (audioFile, conversationId, replyTarget, duration = 0) => {
        enqueueMediaMessage({
            file: audioFile,
            conversationId,
            replyToMessage: replyTarget,
            purpose: "voice",
            type: "audio",
            duration
        });
        if (replyTarget) {
            dispatch(setReplyTo({ conversationId, message: null }));
        }
    };

    const startVoiceRecording = async opts => {
        if (recPhase !== "idle") return false;
        // getUserMedia requires HTTPS (or localhost) and a user gesture.
        if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
            setComposerError(
                "Microphone access requires a secure HTTPS connection. Open Sync using its HTTPS address and try again."
            );
            return false;
        }
        if (typeof window.MediaRecorder === "undefined") {
            setComposerError("Voice recording is not supported by this browser.");
            return false;
        }

        // Prevent two recorders from starting if touch and click fire together
        if (recStartingRef.current) return false;
        recStartingRef.current = true;
        // Play before starting the recorder so the chime is not captured in the recording
        // Sound already played on finger-down on the mic button (handleMicPointerDown) — otherwise (another button) play it here
        if (!opts?.soundPlayed) playSound("recStart");

        setComposerError("");
        setShowMicrophoneHelp(false);
        let stream;
        try {
            // Calling this directly from the microphone button opens the
            // browser's native Allow / Block permission prompt when needed.
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });

            const mimeType = [
                "audio/webm;codecs=opus",
                "audio/webm",
                "audio/mp4"
            ].find(type => MediaRecorder.isTypeSupported?.(type));
            const recorder = new MediaRecorder(
                stream,
                mimeType ? { mimeType } : undefined
            );
            const recordingType = recorder.mimeType || mimeType || "audio/webm";
            audioChunksRef.current = [];
            recDiscardRef.current = false;
            recElapsedRef.current = 0;
            clearTimeout(recDiscardTimerRef.current);
            recContextRef.current = {
                conversationId: activeConversationId,
                replyingTo
            };

            recorder.ondataavailable = evt => {
                if (evt.data.size > 0) audioChunksRef.current.push(evt.data);
            };

            recorder.onerror = () => {
                teardownRecordingResources();
                recDiscardRef.current = true;
                setRecPhase("idle");
                setRecordingSeconds(0);
                setComposerError("The microphone recording could not be started. Please try again.");
            };

            recorder.onstop = () => {
                // a stale recorder must not tear down a newer recording
                if (mediaRecorderRef.current === recorder) {
                    teardownRecordingResources();
                }
                const discarded = recDiscardRef.current;
                const chunks = audioChunksRef.current;
                audioChunksRef.current = [];
                if (discarded || chunks.length === 0) return;

                setRecPhase("idle");
                setRecordingSeconds(0);

                const cleanMime = String(recordingType || "audio/webm").split(";")[0];
                const blob = new Blob(chunks, { type: cleanMime });
                const extension = cleanMime.includes("mp4") ? "m4a" : "webm";
                const audioFile = new File(
                    [blob],
                    `voice_${Date.now()}.${extension}`,
                    { type: cleanMime }
                );
                const recordedDuration = Math.max(
                    1,
                    Math.round((recElapsedRef.current || 0) / 1000)
                );
                const { conversationId, replyingTo: replyTarget } =
                    recContextRef.current;
                uploadAndSendVoice(audioFile, conversationId, replyTarget, recordedDuration);
            };

            mediaRecorderRef.current = recorder;
            recStreamRef.current = stream;
            recorder.start();
            startWaveform(stream);
            setRecPhase("recording");
            setRecordingSeconds(0);
            recLastTickRef.current = Date.now();
            recordTimerRef.current = setInterval(() => {
                const now = Date.now();
                if (mediaRecorderRef.current?.state === "recording") {
                    recElapsedRef.current += now - recLastTickRef.current;
                    setRecordingSeconds(Math.floor(recElapsedRef.current / 1000));
                }
                recLastTickRef.current = now;
            }, 200);
            recStartingRef.current = false;
            return true;
        } catch (err) {
            recStartingRef.current = false;
            stream?.getTracks().forEach(track => track.stop());
            teardownRecordingResources();
            const messages = {
                NotAllowedError: "Please allow microphone access in your browser to record a voice message.",
                PermissionDeniedError: "Please allow microphone access in your browser to record a voice message.",
                NotFoundError: "No microphone was found on this device.",
                NotReadableError: "The microphone is already in use by another app."
            };
            if (
                err?.name === "NotAllowedError" ||
                err?.name === "PermissionDeniedError" ||
                err?.name === "SecurityError"
            ) {
                setShowMicrophoneHelp(true);
            } else {
                setComposerError(
                    messages[err?.name] ||
                    err?.message ||
                    "Could not access the microphone. Check your browser permissions and try again."
                );
            }
            return false;
        }
    };

    const togglePauseVoiceRecording = () => {
        const recorder = mediaRecorderRef.current;
        if (!recorder) return;
        if (recorder.state === "recording") {
            // Sound first: heavy work from recorder.pause() and state updates should not delay the sound
            playSound("recPause");
            recElapsedRef.current += Date.now() - recLastTickRef.current;
            recorder.pause();
            setRecPhase("paused");
        } else if (recorder.state === "paused") {
            // Play sound first, then resume shortly after so the sound is not captured in the recording
            playSound("recPlay");
            setTimeout(() => {
                if (recorder.state !== "paused") return;
                recLastTickRef.current = Date.now();
                recorder.resume();
                resumeAudio();
                setRecPhase("recording");
            }, 300);
        }
    };

    // Delete: throw the recording away with a short exit animation.
    const discardVoiceRecording = (silent = false) => {
        // Sound first: recorder.stop() and releasing the mic take time on phones, so play the sound beforehand
        if (!silent) playSound("recDelete");
        const recorder = mediaRecorderRef.current;
        recDiscardRef.current = true;
        audioChunksRef.current = [];
        if (recorder && recorder.state !== "inactive") {
            try { recorder.stop(); } catch { /* already stopped */ }
        }
        teardownRecordingResources();
        clearTimeout(recDiscardTimerRef.current);
        if (silent) {
            setRecPhase("idle");
            setRecordingSeconds(0);
            return;
        }
        setRecPhase("discarding");
        recDiscardTimerRef.current = setTimeout(() => {
            setRecPhase("idle");
            setRecordingSeconds(0);
        }, 460);
    };

    // Send: only now the voice message is uploaded and delivered.
    const sendVoiceRecording = () => {
        const recorder = mediaRecorderRef.current;
        if (!recorder || recorder.state === "inactive") return;
        if (recPhase === "recording") {
            recElapsedRef.current += Date.now() - recLastTickRef.current;
        }
        if (recElapsedRef.current < MIN_VOICE_MS) {
            discardVoiceRecording();
            setComposerError("Voice message is too short. Hold on a little longer.");
            return;
        }
        recDiscardRef.current = false;
        recorder.stop();
    };

    // ---- Hold-to-record: hold mic to record · release to send · swipe left = delete · swipe up = pause ----
    // (a short tap/click starts locked recording as before: with delete · pause/play · send buttons)
    voiceActionsRef.current = {
        start: startVoiceRecording,
        send: sendVoiceRecording,
        discard: discardVoiceRecording,
        togglePause: togglePauseVoiceRecording
    };

    const buzz = ms => {
        try {
            navigator.vibrate?.(ms);
        } catch {
            /* not supported on all devices */
        }
    };

    // Store swipe distance in a CSS variable (no re-render, so no lag)
    const setHoldVisual = (dx, dy = 0) => {
        const bar = composerBarRef.current;
        if (!bar) return;
        const clamped = Math.max(-150, Math.min(30, dx));
        bar.style.setProperty("--hold-dx", `${clamped}px`);
        bar.style.setProperty(
            "--hold-dy",
            `${Math.max(-90, Math.min(0, dy))}px`
        );
        bar.style.setProperty(
            "--hold-p",
            String(Math.min(1, Math.max(0, -dx / HOLD_DELETE_PX)))
        );
    };

    const beginHoldRecording = async () => {
        const h = holdRef.current;
        h.timer = 0;
        if (!h.active || h.done) return;
        h.started = true;
        h.dx = 0;
        setHoldVisual(0);
        setHoldArm(null);
        setHoldMode(true);
        buzz(12);
        const ok = await voiceActionsRef.current.start({ soundPlayed: true });
        if (!ok) {
            h.active = false;
            h.done = true;
            setHoldMode(false);
            return;
        }
        if (h.released || !h.active) {
            // Finger lifted before the mic started (e.g., on permission prompt) → continue as a locked recording
            h.done = true;
            setHoldMode(false);
        }
    };

    const handleMicPointerDown = e => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        if (recPhase !== "idle" || uploadingMedia) return;
        const h = holdRef.current;
        clearTimeout(h.timer);
        Object.assign(h, {
            active: true,
            pointerId: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            dx: 0,
            started: false,
            released: false,
            done: false
        });
        try {
            e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
            /* ignore */
        }
        // Play sound immediately on finger-down — without waiting for the hold timer and heavy re-render (which took ~0.5–1s on phones)
        playSound("recStart");
        h.timer = setTimeout(beginHoldRecording, HOLD_DELAY_MS);
    };

    const handleMicPointerMove = e => {
        const h = holdRef.current;
        if (!h.active || e.pointerId !== h.pointerId) return;
        const dx = e.clientX - h.startX;

        if (!h.started) {
            // If moved too far before hold triggers, this is not a hold — cancel
            if (
                Math.abs(dx) > HOLD_SLOP_PX ||
                Math.abs(e.clientY - h.startY) > HOLD_SLOP_PX
            ) {
                clearTimeout(h.timer);
                h.timer = 0;
                h.active = false;
            }
            return;
        }
        if (h.done) return;

        const dy = e.clientY - h.startY;
        h.dx = dx;
        setHoldVisual(dx, dy);

        // Swipe up → pause immediately, then switch to the locked panel (delete · play · send)
        if (dy <= -HOLD_PAUSE_UP_PX && Math.abs(dy) > Math.abs(dx) * 0.8) {
            if (mediaRecorderRef.current?.state === "recording") {
                h.done = true;
                buzz(14);
                voiceActionsRef.current.togglePause();
                setPausedFromHold(true);
                setHoldMode(false);
                setHoldArm(null);
                setHoldVisual(0, 0);
            }
            return;
        }

        // Dragging far enough left arms delete (releasing deletes it); sliding back cancels
        const arm = dx <= -HOLD_DELETE_PX ? "delete" : null;
        setHoldArm(prev => {
            if (prev !== arm && arm) buzz(10);
            return prev === arm ? prev : arm;
        });
    };

    const handleMicPointerUp = e => {
        const h = holdRef.current;
        if (!h.active || e.pointerId !== h.pointerId) return;
        clearTimeout(h.timer);
        h.timer = 0;
        h.active = false;
        h.released = true;
        try {
            e.currentTarget.releasePointerCapture?.(e.pointerId);
        } catch {
            /* ignore */
        }

        // Released before hold triggered = normal tap → locked recording
        if (!h.started) {
            voiceActionsRef.current.start({ soundPlayed: true });
            return;
        }
        if (h.done) return;
        const rec = mediaRecorderRef.current;
        // Mic is still starting: beginHoldRecording will switch to locked recording automatically
        if (!rec || rec.state === "inactive") return;

        h.done = true;
        if (h.dx <= -HOLD_DELETE_PX) {
            voiceActionsRef.current.discard();
        } else {
            voiceActionsRef.current.send();
        }
    };

    // If the browser/system steals the touch, do not lose the recording — continue as a locked recording
    const handleMicPointerCancel = e => {
        const h = holdRef.current;
        if (!h.active || e.pointerId !== h.pointerId) return;
        clearTimeout(h.timer);
        h.timer = 0;
        h.active = false;
        h.released = true;
        if (h.started && !h.done) {
            h.done = true;
            setHoldMode(false);
            setHoldArm(null);
            setHoldVisual(0);
        }
    };

    // Clean up all hold-related state once recording finishes (send/delete)
    useEffect(() => {
        if (recPhase !== "idle") return;
        setHoldMode(false);
        setHoldArm(null);
        setPausedFromHold(false);
        const bar = composerBarRef.current;
        bar?.style.removeProperty("--hold-dx");
        bar?.style.removeProperty("--hold-dy");
        bar?.style.removeProperty("--hold-p");
    }, [recPhase]);

    useEffect(() => () => clearTimeout(holdRef.current.timer), []);

    // Leaving the chat (or switching conversation) while recording cancels it.
    useEffect(() => {
        return () => {
            if (mediaRecorderRef.current?.state && mediaRecorderRef.current.state !== "inactive") {
                recDiscardRef.current = true;
                try { mediaRecorderRef.current.stop(); } catch { /* ignore */ }
            }
            teardownRecordingResources();
            clearTimeout(recDiscardTimerRef.current);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (
            recContextRef.current.conversationId &&
            String(recContextRef.current.conversationId) !== String(activeConversationId) &&
            mediaRecorderRef.current?.state &&
            mediaRecorderRef.current.state !== "inactive"
        ) {
            discardVoiceRecording(true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeConversationId]);

    // ChatPage's "Try Again" button uses this to start recording
    voiceApiRef.current = { start: startVoiceRecording };

    return (
        <>
            {canSendInActive && (
                <form
                    ref={composerBarRef}
                    className={`sync-composer-bar ${
                        isRecording && holdMode
                            ? "is-holding"
                            : ""
                    }`}
                    onSubmit={onSendText}
                >
                    {recPhase === "idle" && (
                        <>
                            <button
                                type="button"
                                className={`sync-icon-btn ${
                                    showAttachSheet
                                        ? "active"
                                        : ""
                                }`}
                                title="Attach"
                                aria-label="Attach"
                                aria-expanded={showAttachSheet}
                                onClick={() =>
                                    setShowAttachSheet(v => !v)
                                }
                                disabled={uploadingMedia}
                            >
                                <Paperclip size={20} />
                            </button>
                            {activeIsGroup && (
                                <button
                                    type="button"
                                    className="sync-icon-btn sync-poll-trigger"
                                    title="Create Poll"
                                    aria-label="Create Poll"
                                    onClick={() =>
                                        setShowCreatePoll(true)
                                    }
                                >
                                    <PollIcon size={21} />
                                </button>
                            )}
                        </>
                    )}

                    {isRecording && holdMode ? (
                        <div
                            className={`sync-voice-hold ${
                                holdArm === "delete"
                                    ? "arm-delete"
                                    : ""
                            } ${
                                recPhase === "discarding"
                                    ? "discarding"
                                    : ""
                            }`}
                            role="group"
                            aria-label="Recording voice message"
                        >
                            <span className="sync-hold-trash">
                                <VoiceTrash
                                    size={18}
                                    open={
                                        holdArm === "delete" ||
                                        recPhase === "discarding"
                                    }
                                    shake={recPhase === "discarding"}
                                />
                            </span>
                            <span className="rec-dot" />
                            <span
                                className="sync-voice-time"
                                aria-live="off"
                            >
                                {formatRecTime(recordingSeconds)}
                            </span>
                            <div
                                className="sync-hold-hint"
                                aria-hidden="true"
                            >
                                <ChevronLeft size={16} />
                                <span>
                                    {holdArm === "delete"
                                        ? "Release to delete"
                                        : "Slide to delete"}
                                </span>
                            </div>
                            <span
                                className="sync-hold-pause-hint"
                                aria-hidden="true"
                            >
                                <Pause size={12} />
                                <ChevronUp size={14} />
                            </span>
                        </div>
                    ) : isRecording ? (
                        <div
                            className={`sync-voice-rec ${recPhase} ${
                                pausedFromHold ? "from-hold" : ""
                            }`}
                            role="group"
                            aria-label="Voice message recorder"
                        >
                            <button
                                type="button"
                                className="sync-voice-btn delete"
                                title="Delete recording"
                                aria-label="Delete recording"
                                onClick={() => discardVoiceRecording()}
                                disabled={recPhase === "discarding"}
                            >
                                <VoiceTrash
                                    size={20}
                                    open={recPhase === "discarding"}
                                />
                            </button>

                            <div className="sync-voice-panel">
                                <span className="rec-dot" />
                                <span
                                    className="sync-voice-time"
                                    aria-live="off"
                                >
                                    {formatRecTime(recordingSeconds)}
                                </span>
                                <div
                                    className="sync-voice-wave"
                                    aria-hidden="true"
                                >
                                    {Array.from(
                                        { length: VOICE_BAR_COUNT },
                                        (_, i) => (
                                            <span
                                                key={i}
                                                ref={el => {
                                                    recBarsRef.current[i] = el;
                                                }}
                                            />
                                        )
                                    )}
                                </div>
                            </div>

                            <button
                                type="button"
                                className="sync-voice-btn pause"
                                title={
                                    recPhase === "paused"
                                        ? "Resume recording"
                                        : "Pause recording"
                                }
                                aria-label={
                                    recPhase === "paused"
                                        ? "Resume recording"
                                        : "Pause recording"
                                }
                                onClick={togglePauseVoiceRecording}
                                disabled={recPhase === "discarding"}
                            >
                                {recPhase === "paused" ? (
                                    <Play key="play" size={19} />
                                ) : (
                                    <Pause key="pause" size={19} />
                                )}
                            </button>

                            <button
                                type="button"
                                className="sync-send-btn sync-voice-send"
                                title="Send voice message"
                                aria-label="Send voice message"
                                onClick={sendVoiceRecording}
                                disabled={recPhase === "discarding"}
                            >
                                <Send size={18} />
                            </button>
                        </div>
                    ) : (
                        <textarea
                            ref={composerInputRef}
                            rows={1}
                            className="sync-composer-input"
                            placeholder="Type a message..."
                            maxLength={4000}
                            value={draftText}
                            onChange={e =>
                                onTypingChange(
                                    e.target.value
                                )
                            }
                            onKeyDown={e => {
                                // On desktop, Enter = send and Shift+Enter = newline. On mobile, Enter = newline and the button sends.
                                if (
                                    e.key === "Enter" &&
                                    !e.shiftKey &&
                                    !e.nativeEvent.isComposing &&
                                    window.matchMedia(
                                        "(pointer: fine)"
                                    ).matches
                                ) {
                                    e.preventDefault();
                                    onSendText(e);
                                }
                            }}
                        />
                    )}

                    {(!isRecording || holdMode) &&
                        (!draftText.trim() ? (
                            <button
                                type="button"
                                className={`sync-icon-btn sync-mic-btn ${
                                    isRecording && holdMode
                                        ? "is-holding"
                                        : ""
                                } ${
                                    holdArm === "delete"
                                        ? "arm-delete"
                                        : ""
                                } ${
                                    isRecording &&
                                    holdMode &&
                                    recPhase === "discarding"
                                        ? "is-discarding"
                                        : ""
                                }`}
                                title="Tap to record · hold to record and release to send"
                                aria-label="Record voice message"
                                onPointerDown={handleMicPointerDown}
                                onPointerMove={handleMicPointerMove}
                                onPointerUp={handleMicPointerUp}
                                onPointerCancel={handleMicPointerCancel}
                                onContextMenu={e => e.preventDefault()}
                                onClick={e => {
                                    // detail === 0 when triggered from keyboard (Enter/Space); touch/mouse is handled by pointer handlers
                                    if (e.detail === 0) startVoiceRecording();
                                }}
                                disabled={uploadingMedia}
                            >
                                <Mic size={20} />
                            </button>
                        ) : (
                            <button
                                type="submit"
                                className="sync-send-btn"
                                title="Send Message"
                                onPointerDown={event => event.preventDefault()}
                            >
                                <Send size={18} />
                            </button>
                        ))}
                </form>
            )}

            <AttachmentSheet
                open={showAttachSheet && canSendInActive && !isRecording}
                disabled={uploadingMedia || !canSendInActive}
                onClose={() => setShowAttachSheet(false)}
                onFilesSelected={onFilesSelected}
                onSendLocation={onSendLocation}
                onSendContact={onSendContact}
            />
        </>
    );
}
