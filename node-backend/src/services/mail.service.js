// SMTP is blocked on Render's free plan, so email delivery is delegated to the PythonAnywhere mail relay.
//   Node (Render) --POST /mail/send + X-Relay-Key--> Flask (PythonAnywhere) --Gmail SMTP--> User
// Required .env: PYTHON_SERVICE_URL, MAIL_RELAY_SECRET (must match Python's config.py exactly)

// Python relay tries two SMTP ports (12s each), so wait longer than that
const RELAY_TIMEOUT_MS = 30_000;
// Relay body limit is 8 KB, so keep HTML compact (verified in tests)
export const MAX_MAIL_HTML_BYTES = 6_000;

const isProd = () =>
    process.env.NODE_ENV === "production" || Boolean(process.env.RENDER);

export class MailRelayError extends Error {
    constructor(code, detail = "", status = 502) {
        super(`${code}${detail ? `: ${detail}` : ""}`);
        this.name = "MailRelayError";
        this.code = code;
        this.status = status;
    }
}

const relayBase = () =>
    String(process.env.PYTHON_SERVICE_URL || "")
        .trim()
        .replace(/\/+$/, "");

export const isMailRelayConfigured = () =>
    Boolean(relayBase() && process.env.MAIL_RELAY_SECRET);

const escapeHtml = s =>
    String(s ?? "").replace(
        /[&<>"']/g,
        c =>
            ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            })[c]
    );

// Gmail's "Copy code" button is decided by Gmail itself (no guarantee); however, a simple, clean OTP email
// (text + code alone on its own line + "valid for N minutes") has the highest chance of triggering it.
// Keep the code out of the Subject and format the email like plain text (better for spam filters).
const buildCodeEmail = ({ fullName, otp, minutes, intro, ignoreNote }) => {
    const name = escapeHtml(String(fullName || "User").split(" ")[0]);
    const code = escapeHtml(otp);
    return (
        `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#202124">` +
        `<p>Dear ${name},</p>` +
        `<p>${intro}</p>` +
        `<p style="font-family:'Courier New',monospace;font-size:28px;font-weight:bold;letter-spacing:4px;background:#f4f4f4;padding:12px 14px;margin:16px 0">${code}</p>` +
        `<p>This OTP is valid for ${minutes} minutes and not to be shared with anyone.</p>` +
        `<p style="color:#5f6368;font-size:13px">${ignoreNote}</p>` +
        `<p>Regards,<br>Team Sync</p>` +
        `</div>`
    );
};

export const buildOtpEmail = ({ fullName, otp, minutes }) => {
    const html = buildCodeEmail({
        fullName,
        otp,
        minutes,
        intro: "Your One-Time Password (OTP) for verifying your Sync account is:",
        ignoreNote: "If you did not try to sign up for Sync, you can ignore this email."
    });
    return { subject: "Your OTP to verify your Sync account", html };
};

// Password reset email (compact HTML within the relay's 8 KB limit)
export const buildPasswordResetEmail = ({ fullName, otp, minutes }) => {
    const html = buildCodeEmail({
        fullName,
        otp,
        minutes,
        intro: "Your One-Time Password (OTP) for resetting your Sync password is:",
        ignoreNote:
            "If you did not ask to reset your password, ignore this email; your password will not change."
    });
    return { subject: "Your OTP to reset your Sync password", html };
};

// Convert relay JSON error into MailRelayError (secret and full body are never logged)
const relayFailure = (status, body) => {
    const message = String(body?.message || "").slice(0, 200);
    if (status === 403)
        return new MailRelayError(
            "relay_forbidden",
            "MAIL_RELAY_SECRET Render আর PythonAnywhere-এ এক নয়",
            502
        );
    if (status === 503)
        return new MailRelayError(
            "relay_not_configured",
            "PythonAnywhere config.py-তে Gmail সেটিং নেই",
            503
        );
    if (status === 429)
        return new MailRelayError("relay_rate_limited", message, 429);
    return new MailRelayError(`relay_http_${status}`, message, 502);
};

export const sendMail = async ({ to, subject, html, fromName }) => {
    if (!isMailRelayConfigured()) {
        throw new MailRelayError(
            "not_configured",
            "PYTHON_SERVICE_URL / MAIL_RELAY_SECRET সেট করা নেই",
            503
        );
    }
    if (Buffer.byteLength(html, "utf8") > MAX_MAIL_HTML_BYTES) {
        throw new MailRelayError("mail_too_large", "", 500);
    }

    const url = `${relayBase()}/api/v1/mail/send`;
    const init = {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-Relay-Key": process.env.MAIL_RELAY_SECRET
        },
        body: JSON.stringify({ to, subject, html, fromName }),
        redirect: "error" // Redirects could leak the secret elsewhere
    };

    // Retry once only on connection failure; do not retry on timeout (avoid keeping the user waiting too long)
    let lastError;
    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            const res = await fetch(url, {
                ...init,
                signal: AbortSignal.timeout(RELAY_TIMEOUT_MS)
            });
            const body = await res.json().catch(() => null);
            if (!res.ok) throw relayFailure(res.status, body);
            return body?.data ?? {};
        } catch (err) {
            if (err instanceof MailRelayError) throw err;
            if (err?.name === "TimeoutError" || err?.name === "AbortError") {
                throw new MailRelayError("relay_timeout", "", 504);
            }
            lastError = err;
        }
    }
    throw new MailRelayError(
        "relay_unreachable",
        String(lastError?.cause?.code || lastError?.message || "").slice(0, 120),
        502
    );
};

// Signup OTP email. In local development without a relay, prints OTP to console (never in production).
export const sendOtpEmail = async ({ to, fullName, otp, minutes }) => {
    if (!isMailRelayConfigured() && !isProd()) {
        console.log(`[DEV][OTP] ${to} -> ${otp}  (mail relay not configured)`);
        return { dev: true };
    }
    const { subject, html } = buildOtpEmail({ fullName, otp, minutes });
    return sendMail({ to, subject, html, fromName: "Sync" });
};

// Password reset OTP. In local development without a relay, prints to console.
export const sendPasswordResetEmail = async ({ to, fullName, otp, minutes }) => {
    if (!isMailRelayConfigured() && !isProd()) {
        console.log(`[DEV][RESET OTP] ${to} -> ${otp}  (mail relay not configured)`);
        return { dev: true };
    }
    const { subject, html } = buildPasswordResetEmail({ fullName, otp, minutes });
    return sendMail({ to, subject, html, fromName: "Sync" });
};
