import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
    UserRound,
    UserPlus,
    AtSign,
    Mail,
    Phone,
    Lock,
    Loader2,
    Eye,
    EyeOff,
    ShieldCheck,
    ArrowLeft,
    RefreshCw,
    CheckCircle2,
    XCircle,
    Sparkles,
    Building2
} from "lucide-react";
import AuthShell from "../components/AuthShell.jsx";
import AvatarPicker from "../components/AvatarPicker.jsx";
import Avatar from "../components/Avatar.jsx";
import {
    clearAuthError,
    clearPendingSignup,
    sendSignupOtp,
    resendSignupOtp,
    verifySignupOtp,
    updateMyProfile
} from "../store/authSlice.js";
import { api } from "../services/api.js";
import { uploadMediaToCloudinary } from "../services/media.js";
import { USERNAME_RE, usernameFromEmail } from "../utils/username.js";
import { isPlatformAdmin } from "../App.jsx";

const OTP_LENGTH = 6;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const normalizeIndianPhone = value => {
    let v = String(value || "").replace(/[\s\-()]/g, "");
    if (v.startsWith("+91")) v = v.slice(3);
    else if (v.startsWith("91") && v.length === 12) v = v.slice(2);
    else if (v.startsWith("0") && v.length === 11) v = v.slice(1);
    return v;
};

const formatTimer = totalSeconds => {
    const sec = Math.max(0, Math.floor(totalSeconds));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
};

export default function RegisterPage() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const {
        loading,
        otpSending,
        error,
        isAuthenticated,
        user,
        serverWaking
    } = useSelector(state => state.auth);

    const [form, setForm] = useState({
        accountType: "user",
        businessName: "",
        username: "",
        fullName: "",
        email: "",
        phoneNumber: "",
        password: ""
    });
    const isBusiness = form.accountType === "business";
    const [showPass, setShowPass] = useState(false);
    const [localError, setLocalError] = useState("");

    // Profile photo (uploaded right after account creation)
    const [avatarFile, setAvatarFile] = useState(null);
    const [avatarPreview, setAvatarPreview] = useState("");
    const [finishing, setFinishing] = useState(false);
    const finishingRef = useRef(false);

    // username: auto-generated from email; stops auto-updating once the user edits it (touched)
    const [usernameTouched, setUsernameTouched] = useState(false);
    const [usernameStatus, setUsernameStatus] = useState("idle"); // idle | checking | available | taken | invalid
    const [usernameSuggestion, setUsernameSuggestion] = useState("");
    const usernameCache = useRef(new Map());
    const [infoMessage, setInfoMessage] = useState("");

    // "form" -> step 1 (account details), "otp" -> step 2 (email OTP verification)
    const [step, setStep] = useState("form");
    const [otpEmail, setOtpEmail] = useState("");
    const [otpDigits, setOtpDigits] = useState(() =>
        Array(OTP_LENGTH).fill("")
    );
    const [resendLeft, setResendLeft] = useState(0);
    const [expiresLeft, setExpiresLeft] = useState(0);

    const digitRefs = useRef([]);

    useEffect(() => {
        dispatch(clearAuthError());
        return () => {
            dispatch(clearPendingSignup());
        };
    }, [dispatch]);

    useEffect(() => {
        if (isAuthenticated && user && !finishingRef.current) {
            navigate(isPlatformAdmin(user) ? "/admin" : "/chats", {
                replace: true
            });
        }
    }, [isAuthenticated, user, navigate]);

    // Show a small preview on the OTP step if a photo was selected
    useEffect(() => {
        if (!avatarFile) {
            setAvatarPreview("");
            return undefined;
        }
        const url = URL.createObjectURL(avatarFile);
        setAvatarPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [avatarFile]);

    // Auto-generate username once email is valid (unless the user already customized it)
    useEffect(() => {
        if (usernameTouched) return;
        const email = form.email.trim().toLowerCase();
        if (!EMAIL_RE.test(email)) return;
        const auto = usernameFromEmail(email);
        if (auto) setForm(prev => (prev.username === auto ? prev : { ...prev, username: auto }));
    }, [form.email, usernameTouched]);

    // Check username availability (query the server 450ms after typing stops)
    useEffect(() => {
        const name = form.username.trim().toLowerCase();
        setUsernameSuggestion("");
        if (!name) {
            setUsernameStatus("idle");
            return undefined;
        }
        if (!USERNAME_RE.test(name)) {
            setUsernameStatus("invalid");
            return undefined;
        }
        const cached = usernameCache.current.get(name);
        if (cached) {
            setUsernameStatus(cached.available ? "available" : "taken");
            setUsernameSuggestion(cached.suggestion || "");
            return undefined;
        }

        setUsernameStatus("checking");
        const controller = new AbortController();
        const timer = setTimeout(async () => {
            try {
                const res = await api.get("/api/v1/auth/username-available", {
                    params: { username: name, email: form.email.trim().toLowerCase() },
                    signal: controller.signal
                });
                const data = res.data?.data || {};
                usernameCache.current.set(name, data);
                if (!data.available && !usernameTouched && data.suggestion) {
                    // If the auto-generated username is taken, substitute an available one
                    usernameCache.current.set(data.suggestion, {
                        available: true,
                        suggestion: null
                    });
                    setForm(prev => ({ ...prev, username: data.suggestion }));
                    return;
                }
                setUsernameStatus(data.available ? "available" : "taken");
                setUsernameSuggestion(data.suggestion || "");
            } catch (err) {
                if (err?.code === "ERR_CANCELED" || err?.name === "CanceledError") return;
                // Do not block on network/server errors; the server re-validates on submit
                setUsernameStatus("idle");
            }
        }, 450);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [form.username]);

    // Decrement resend cooldown and code expiry timers every second
    useEffect(() => {
        if (step !== "otp") return undefined;
        const timer = setInterval(() => {
            setResendLeft(prev => (prev > 0 ? prev - 1 : 0));
            setExpiresLeft(prev => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [step]);

    const handleChange = e => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
        setLocalError("");
        if (error) dispatch(clearAuthError());
    };

    const handleUsernameChange = e => {
        const value = e.target.value
            .toLowerCase()
            .replace(/[^a-z0-9_]/g, "")
            .slice(0, 20);
        setLocalError("");
        if (error) dispatch(clearAuthError());
        if (!value) {
            // Clearing the entire field switches back to auto mode
            setUsernameTouched(false);
            setForm(prev => ({
                ...prev,
                username: EMAIL_RE.test(prev.email.trim()) ? usernameFromEmail(prev.email) : ""
            }));
            return;
        }
        setUsernameTouched(true);
        setForm(prev => ({ ...prev, username: value }));
    };

    const resetUsernameToAuto = () => {
        setUsernameTouched(false);
        setForm(prev => ({
            ...prev,
            username: EMAIL_RE.test(prev.email.trim()) ? usernameFromEmail(prev.email) : ""
        }));
    };

    const applySuggestion = () => {
        if (!usernameSuggestion) return;
        setUsernameTouched(true);
        usernameCache.current.set(usernameSuggestion, { available: true, suggestion: null });
        setForm(prev => ({ ...prev, username: usernameSuggestion }));
    };

    const focusDigit = index => {
        const el = digitRefs.current[index];
        if (el) {
            el.focus();
            el.select?.();
        }
    };

    const handleSendOtp = async e => {
        e.preventDefault();
        setLocalError("");
        setInfoMessage("");
        dispatch(clearAuthError());

        const cleanUsername = form.username.trim().toLowerCase();
        if (!/^[a-z][a-z0-9_]{2,19}$/.test(cleanUsername)) {
            setLocalError(
                "Username must be 3–20 characters, start with a letter, and contain only lowercase letters, numbers, or _"
            );
            return;
        }
        if (usernameStatus === "taken") {
            setLocalError("This username is already taken. Please choose another one.");
            return;
        }
        const cleanBusinessName = form.businessName.replace(/\s+/g, " ").trim();
        if (isBusiness) {
            if (!avatarFile) {
                setLocalError("Please add a business logo or profile photo to continue");
                return;
            }
            if (cleanBusinessName.length < 2 || cleanBusinessName.length > 60) {
                setLocalError("Business name must be 2–60 characters");
                return;
            }
        }
        if (form.fullName.trim().length < 3) {
            setLocalError("Full name must be at least 3 characters");
            return;
        }
        const cleanEmail = form.email.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
            setLocalError("Enter a valid email address");
            return;
        }
        const rawPhone = form.phoneNumber.trim();
        const normalizedPhone = rawPhone ? normalizeIndianPhone(rawPhone) : "";
        if (isBusiness) {
            // Phone is optional for Business accounts; only validate format if provided
            if (normalizedPhone && !/^[6-9]\d{9}$/.test(normalizedPhone)) {
                setLocalError("Enter a valid 10-digit Indian mobile number");
                return;
            }
        } else if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
            setLocalError("Enter a valid 10-digit Indian mobile number");
            return;
        }
        if (form.password.length < 8) {
            setLocalError("Password must be at least 8 characters");
            return;
        }

        const payload = {
            accountType: isBusiness ? "business" : "user",
            username: cleanUsername,
            fullName: form.fullName.trim(),
            email: cleanEmail,
            password: form.password
        };
        if (isBusiness) payload.businessName = cleanBusinessName;
        if (normalizedPhone) payload.phoneNumber = normalizedPhone;

        const res = await dispatch(sendSignupOtp(payload));

        if (sendSignupOtp.fulfilled.match(res)) {
            const payload = res.payload || {};
            setOtpEmail(payload.email || cleanEmail);
            setOtpDigits(Array(OTP_LENGTH).fill(""));
            setResendLeft(payload.resendAfterSeconds ?? 60);
            setExpiresLeft(payload.expiresInSeconds ?? 600);
            setInfoMessage(
                payload.message ||
                    "Verification code sent! Check your inbox or spam folder."
            );
            setStep("otp");
            setTimeout(() => focusDigit(0), 60);
        } else if (res.payload?.retryAfterSeconds) {
            // Allow proceeding to the OTP screen even if a code was already sent and the request hits the cooldown
            setOtpEmail(cleanEmail);
            setResendLeft(res.payload.retryAfterSeconds);
            if (!expiresLeft) setExpiresLeft(600);
            setStep("otp");
            setTimeout(() => focusDigit(0), 60);
        }
    };

    const handleDigitChange = (index, rawValue) => {
        setLocalError("");
        if (error) dispatch(clearAuthError());

        const digitsOnly = String(rawValue || "").replace(/\D/g, "");
        if (!digitsOnly) {
            setOtpDigits(prev => {
                const next = [...prev];
                next[index] = "";
                return next;
            });
            return;
        }

        // Distribute pasted or typed multi-digit input sequentially across the boxes
        if (digitsOnly.length > 1) {
            const chars = digitsOnly.slice(0, OTP_LENGTH).split("");
            setOtpDigits(prev => {
                const next = [...prev];
                for (let i = 0; i < chars.length && index + i < OTP_LENGTH; i++) {
                    next[index + i] = chars[i];
                }
                return next;
            });
            const targetIndex = Math.min(
                index + chars.length,
                OTP_LENGTH - 1
            );
            focusDigit(targetIndex);
            return;
        }

        const digit = digitsOnly[0];
        setOtpDigits(prev => {
            const next = [...prev];
            next[index] = digit;
            return next;
        });
        if (index < OTP_LENGTH - 1) {
            focusDigit(index + 1);
        }
    };

    const handleDigitKeyDown = (index, e) => {
        if (e.key === "Backspace") {
            if (otpDigits[index]) {
                setOtpDigits(prev => {
                    const next = [...prev];
                    next[index] = "";
                    return next;
                });
            } else if (index > 0) {
                e.preventDefault();
                setOtpDigits(prev => {
                    const next = [...prev];
                    next[index - 1] = "";
                    return next;
                });
                focusDigit(index - 1);
            }
        } else if (e.key === "ArrowLeft" && index > 0) {
            e.preventDefault();
            focusDigit(index - 1);
        } else if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
            e.preventDefault();
            focusDigit(index + 1);
        }
    };

    const handleOtpPaste = e => {
        const pasted = (e.clipboardData?.getData("text") || "").replace(
            /\D/g,
            ""
        );
        if (!pasted) return;
        e.preventDefault();
        setLocalError("");
        if (error) dispatch(clearAuthError());

        const chars = pasted.slice(0, OTP_LENGTH).split("");
        const next = Array(OTP_LENGTH).fill("");
        chars.forEach((c, idx) => {
            next[idx] = c;
        });
        setOtpDigits(next);
        focusDigit(Math.min(chars.length, OTP_LENGTH) - 1);
    };

    const handleVerifyOtp = async e => {
        e.preventDefault();
        setLocalError("");
        setInfoMessage("");
        dispatch(clearAuthError());

        const code = otpDigits.join("");
        if (!/^\d{6}$/.test(code)) {
            setLocalError("Please enter the 6-digit verification code");
            return;
        }

        // Hold off auto-redirect after account creation until the selected photo finishes uploading
        finishingRef.current = Boolean(avatarFile);

        const res = await dispatch(
            verifySignupOtp({
                email: otpEmail || form.email.trim().toLowerCase(),
                otp: code
            })
        );

        if (!verifySignupOtp.fulfilled.match(res)) {
            finishingRef.current = false;
            return;
        }

        const createdUser = res.payload?.user;
        let avatarFailed = false;
        if (avatarFile) {
            setFinishing(true);
            try {
                const media = await uploadMediaToCloudinary(avatarFile, undefined, {
                    purpose: "avatar"
                });
                await dispatch(updateMyProfile({ avatar: media.url })).unwrap();
            } catch {
                avatarFailed = true;
            }
        }

        finishingRef.current = false;
        if (isBusiness || createdUser?.accountType === "business") {
            // Route Business signups directly to the Business page (to check admin review status)
            navigate("/business", {
                replace: true,
                state: { justRegistered: true, avatarUploadFailed: avatarFailed }
            });
            return;
        }
        if (avatarFailed) {
            // Account was created; only the photo failed, so redirect to Profile and prompt to re-upload
            navigate("/profile", { replace: true, state: { avatarUploadFailed: true } });
            return;
        }
        navigate(isPlatformAdmin(createdUser) ? "/admin" : "/chats", {
            replace: true
        });
    };

    const handleResendOtp = async () => {
        if (resendLeft > 0 || otpSending || loading) return;
        setLocalError("");
        setInfoMessage("");
        dispatch(clearAuthError());

        const targetEmail = otpEmail || form.email.trim().toLowerCase();
        const res = await dispatch(resendSignupOtp({ email: targetEmail }));

        if (resendSignupOtp.fulfilled.match(res)) {
            const payload = res.payload || {};
            setOtpDigits(Array(OTP_LENGTH).fill(""));
            setResendLeft(payload.resendAfterSeconds ?? 60);
            setExpiresLeft(payload.expiresInSeconds ?? 600);
            setInfoMessage(
                payload.message ||
                    "A new 6-digit code has been sent to your email."
            );
            focusDigit(0);
        } else if (res.payload?.retryAfterSeconds) {
            setResendLeft(res.payload.retryAfterSeconds);
        }
    };

    const handleBackToForm = () => {
        setStep("form");
        setLocalError("");
        setInfoMessage("");
        dispatch(clearAuthError());
    };

    const joinedOtp = otpDigits.join("");
    const isOtpComplete = joinedOtp.length === OTP_LENGTH;

    return (
        <AuthShell serverWaking={serverWaking}>
            {step === "form" ? (
                <>
                    <div className="sync-auth-head">
                        <h1>
                            {isBusiness
                                ? "Create a Business account"
                                : "Create your account"}
                        </h1>
                        <p>
                            {isBusiness
                                ? "Set up your brand identity on Sync. An admin will review and approve your Business badge."
                                : "Chat with friends and groups in real time. We will send a 6-digit code to verify your email."}
                        </p>
                    </div>

                    <div
                        className={`sync-acct-switch${isBusiness ? " is-business" : ""}`}
                        role="tablist"
                        aria-label="Account type"
                    >
                        <span className="sync-acct-switch-pill" aria-hidden="true" />
                        <button
                            type="button"
                            role="tab"
                            aria-selected={!isBusiness}
                            className={!isBusiness ? "is-active" : ""}
                            onClick={() => {
                                setForm(prev => ({ ...prev, accountType: "user" }));
                                setLocalError("");
                            }}
                        >
                            <UserRound size={16} />
                            <span>Personal</span>
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={isBusiness}
                            className={isBusiness ? "is-active" : ""}
                            onClick={() => {
                                setForm(prev => ({ ...prev, accountType: "business" }));
                                setLocalError("");
                            }}
                        >
                            <Building2 size={16} />
                            <span>Business</span>
                        </button>
                    </div>

                    {(localError || error) && (
                        <div className="sync-alert error">
                            {localError || error}
                        </div>
                    )}

                    <form className="sync-auth-form" onSubmit={handleSendOtp}>
                        <AvatarPicker
                            file={avatarFile}
                            onChange={setAvatarFile}
                            onError={setLocalError}
                            disabled={loading}
                            required={isBusiness}
                        />

                        {isBusiness && (
                            <div className="sync-field sync-biz-field">
                                <label htmlFor="reg-biz-name">Business name</label>
                                <div className="sync-input-icon">
                                    <Building2 size={18} />
                                    <input
                                        id="reg-biz-name"
                                        type="text"
                                        name="businessName"
                                        placeholder="Acme Stores"
                                        value={form.businessName}
                                        onChange={handleChange}
                                        maxLength={60}
                                        required
                                    />
                                </div>
                                <p className="sync-biz-field-hint">
                                    Shown on your Business profile and reviewed by an admin before approval.
                                </p>
                            </div>
                        )}

                        <div className="sync-field">
                            <label htmlFor="reg-name">Full name</label>
                            <div className="sync-input-icon">
                                <UserRound size={18} />
                                <input
                                    id="reg-name"
                                    type="text"
                                    name="fullName"
                                    placeholder="Anubhab Dutta"
                                    value={form.fullName}
                                    onChange={handleChange}
                                    maxLength={50}
                                    autoComplete="name"
                                    required
                                />
                            </div>
                        </div>

                        <div className="sync-field">
                            <label htmlFor="reg-email">Email address</label>
                            <div className="sync-input-icon">
                                <Mail size={18} />
                                <input
                                    id="reg-email"
                                    type="email"
                                    name="email"
                                    placeholder="you@example.com"
                                    value={form.email}
                                    onChange={handleChange}
                                    autoComplete="email"
                                    required
                                />
                            </div>
                        </div>

                        <div className="sync-field sync-username-field">
                            <div className="sync-username-label">
                                <label htmlFor="reg-username">Username</label>
                                {usernameTouched ? (
                                    <button
                                        type="button"
                                        className="sync-username-chip is-action"
                                        onClick={resetUsernameToAuto}
                                    >
                                        <Sparkles size={12} />
                                        <span>Auto</span>
                                    </button>
                                ) : (
                                    form.username && (
                                        <span className="sync-username-chip">
                                            <Sparkles size={12} />
                                            <span>From your email</span>
                                        </span>
                                    )
                                )}
                            </div>
                            <div
                                className={`sync-input-icon sync-username-input is-${usernameStatus}`}
                            >
                                <AtSign size={18} />
                                <input
                                    id="reg-username"
                                    type="text"
                                    name="username"
                                    placeholder="jarvis_01"
                                    value={form.username}
                                    onChange={handleUsernameChange}
                                    maxLength={20}
                                    autoComplete="username"
                                    autoCapitalize="none"
                                    autoCorrect="off"
                                    spellCheck={false}
                                    required
                                />
                                <span className="sync-username-state" aria-hidden="true">
                                    {usernameStatus === "checking" && (
                                        <Loader2 size={17} className="spin" />
                                    )}
                                    {usernameStatus === "available" && (
                                        <CheckCircle2 size={17} />
                                    )}
                                    {(usernameStatus === "taken" ||
                                        usernameStatus === "invalid") && (
                                        <XCircle size={17} />
                                    )}
                                </span>
                            </div>
                            <p
                                className={`sync-username-hint is-${usernameStatus}`}
                                aria-live="polite"
                            >
                                {usernameStatus === "available" &&
                                    `@${form.username} is available`}
                                {usernameStatus === "checking" && "Checking availability…"}
                                {usernameStatus === "invalid" &&
                                    "3–20 characters, start with a letter, only a–z, 0–9 and _"}
                                {usernameStatus === "taken" && (
                                    <>
                                        <span>@{form.username} is already taken.</span>
                                        {usernameSuggestion && (
                                            <button
                                                type="button"
                                                className="sync-username-suggest"
                                                onClick={applySuggestion}
                                            >
                                                Use @{usernameSuggestion}
                                            </button>
                                        )}
                                    </>
                                )}
                                {usernameStatus === "idle" &&
                                    (usernameTouched
                                        ? "You can change it anytime before you sign up."
                                        : "Created automatically from your email — tap to change it.")}
                            </p>
                        </div>

                        <div className="sync-field">
                            <label htmlFor="reg-phone">
                                Indian mobile number (10 digits)
                                {isBusiness && (
                                    <span className="sync-optional-tag">Optional</span>
                                )}
                            </label>
                            <div className="sync-input-icon">
                                <Phone size={18} />
                                <input
                                    id="reg-phone"
                                    type="tel"
                                    name="phoneNumber"
                                    placeholder={
                                        isBusiness
                                            ? "Optional — 9876543210"
                                            : "9876543210 or +91 9876543210"
                                    }
                                    value={form.phoneNumber}
                                    onChange={handleChange}
                                    autoComplete="tel"
                                    required={!isBusiness}
                                />
                            </div>
                        </div>

                        <div className="sync-field">
                            <label htmlFor="reg-pass">
                                Password (min 8 characters)
                            </label>
                            <div className="sync-input-icon">
                                <Lock size={18} />
                                <input
                                    id="reg-pass"
                                    type={showPass ? "text" : "password"}
                                    name="password"
                                    placeholder="At least 8 characters"
                                    value={form.password}
                                    onChange={handleChange}
                                    minLength={8}
                                    maxLength={64}
                                    autoComplete="new-password"
                                    required
                                />
                                <button
                                    type="button"
                                    className="sync-pass-toggle"
                                    onClick={() => setShowPass(v => !v)}
                                    aria-label={
                                        showPass
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                >
                                    {showPass ? (
                                        <EyeOff size={18} />
                                    ) : (
                                        <Eye size={18} />
                                    )}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            className={`sync-btn ${isBusiness ? "biz-gold" : "primary"} full lg`}
                            disabled={loading || (isBusiness && !avatarFile)}
                            title={
                                isBusiness && !avatarFile
                                    ? "Add a business logo to continue"
                                    : ""
                            }
                        >
                            {loading ? (
                                <>
                                    <Loader2 size={18} className="spin" />
                                    <span>Sending verification code...</span>
                                </>
                            ) : (
                                <>
                                    <UserPlus size={18} />
                                    <span>Send verification code</span>
                                </>
                            )}
                        </button>
                    </form>
                </>
            ) : (
                <>
                    <div className="sync-auth-head">
                        <h1>Verify your email</h1>
                        <p>
                            Enter the 6-digit verification code we sent to your
                            email address.
                        </p>
                        <div className="sync-otp-summary">
                            <Avatar
                                src={avatarPreview}
                                name={
                                    isBusiness
                                        ? form.businessName || form.fullName
                                        : form.fullName || form.username
                                }
                                size={44}
                            />
                            <div>
                                <strong>
                                    {isBusiness
                                        ? form.businessName.trim() || form.fullName.trim()
                                        : form.fullName.trim() || form.username}
                                </strong>
                                <span>@{form.username}</span>
                            </div>
                            {isBusiness && (
                                <span className="sync-biz-chip">
                                    <Building2 size={12} /> Business
                                </span>
                            )}
                        </div>
                        <div className="sync-otp-email-bar">
                            <span className="sync-otp-email-badge">
                                <Mail size={15} />
                                <strong>{otpEmail}</strong>
                            </span>
                            <button
                                type="button"
                                className="sync-otp-change-btn"
                                onClick={handleBackToForm}
                                disabled={loading}
                            >
                                <ArrowLeft size={14} />
                                <span>Change details</span>
                            </button>
                        </div>
                    </div>

                    {(localError || error) && (
                        <div className="sync-alert error">
                            {localError || error}
                        </div>
                    )}

                    {!localError && !error && infoMessage && (
                        <div className="sync-alert success">
                            <CheckCircle2 size={17} />
                            <span>{infoMessage}</span>
                        </div>
                    )}

                    <form className="sync-auth-form" onSubmit={handleVerifyOtp}>
                        <div className="sync-field">
                            <label htmlFor="otp-digit-0">
                                6-digit verification code
                            </label>
                            <div
                                className="sync-otp-grid"
                                onPaste={handleOtpPaste}
                            >
                                {otpDigits.map((digit, idx) => (
                                    <input
                                        key={idx}
                                        id={`otp-digit-${idx}`}
                                        ref={el => {
                                            digitRefs.current[idx] = el;
                                        }}
                                        type="text"
                                        inputMode="numeric"
                                        pattern="[0-9]*"
                                        maxLength={6}
                                        autoComplete={
                                            idx === 0
                                                ? "one-time-code"
                                                : "off"
                                        }
                                        className={`sync-otp-digit${digit ? " is-filled" : ""}`}
                                        value={digit}
                                        onChange={e =>
                                            handleDigitChange(
                                                idx,
                                                e.target.value
                                            )
                                        }
                                        onKeyDown={e =>
                                            handleDigitKeyDown(idx, e)
                                        }
                                        aria-label={`Digit ${idx + 1}`}
                                        disabled={loading || finishing}
                                    />
                                ))}
                            </div>
                        </div>

                        <div className="sync-otp-meta">
                            <span className="sync-otp-timer">
                                {expiresLeft > 0
                                    ? `Code expires in ${formatTimer(expiresLeft)}`
                                    : "Code expired — request a new one"}
                            </span>

                            <button
                                type="button"
                                className="sync-otp-resend-btn"
                                onClick={handleResendOtp}
                                disabled={
                                    resendLeft > 0 || otpSending || loading
                                }
                            >
                                {otpSending ? (
                                    <>
                                        <Loader2 size={14} className="spin" />
                                        <span>Sending...</span>
                                    </>
                                ) : resendLeft > 0 ? (
                                    <span>Resend in {resendLeft}s</span>
                                ) : (
                                    <>
                                        <RefreshCw size={14} />
                                        <span>Resend code</span>
                                    </>
                                )}
                            </button>
                        </div>

                        <button
                            type="submit"
                            className="sync-btn primary full lg"
                            disabled={loading || finishing || !isOtpComplete}
                        >
                            {finishing ? (
                                <>
                                    <Loader2 size={18} className="spin" />
                                    <span>Setting up your profile photo...</span>
                                </>
                            ) : loading ? (
                                <>
                                    <Loader2 size={18} className="spin" />
                                    <span>Verifying & creating account...</span>
                                </>
                            ) : (
                                <>
                                    <ShieldCheck size={18} />
                                    <span>Verify & create account</span>
                                </>
                            )}
                        </button>
                    </form>
                </>
            )}

            <div className="sync-auth-footer">
                <span>Already have an account?</span>
                <Link to="/login">Sign in</Link>
            </div>
        </AuthShell>
    );
}
