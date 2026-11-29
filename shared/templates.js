// Sync Business Messaging — নিরাপদ প্লেইন-টেক্সট টেমপ্লেট ভ্যালিডেটর ও রেন্ডারার (কোনো HTML/eval নয়)
const ALLOWED_SYSTEM_VARS = new Set(["code", "business", "minutes", "name"]);
const VAR_RE = /\{\{\s*([a-zA-Z][a-zA-Z0-9_.]{0,29})\s*\}\}/g;
const CONTROL_RE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;

export const DEFAULT_OTP_TEMPLATE =
    "{{code}} is your {{business}} verification code. It is valid for {{minutes}} minutes.";
export const DEFAULT_NOTICE_TEMPLATE = "{{vars.message}}";

export const OTP_SECURITY_FOOTER =
    "Never share this code with anyone. No company will ask you to forward it.";

export const cleanPlainText = (value, maxLen = 500) =>
    String(value ?? "")
        .replace(CONTROL_RE, "")
        .replace(/[<>]/g, "")
        .trim()
        .slice(0, maxLen);

export const validateTemplate = ({ body, title = "", kind = "notification" }) => {
    const errors = [];
    const text = String(body ?? "");
    const heading = String(title ?? "");

    if (!text.trim() || text.length > 400) {
        errors.push("Template body must be 1–400 characters");
    }
    if (heading.length > 80) {
        errors.push("Template title must be at most 80 characters");
    }
    if (/[<>]/.test(text + heading)) {
        errors.push("HTML tags (< or >) are not allowed in templates");
    }

    const used = [...text.matchAll(VAR_RE)].map(m => m[1]);
    for (const v of used) {
        if (
            !ALLOWED_SYSTEM_VARS.has(v) &&
            !/^vars\.[a-zA-Z][a-zA-Z0-9_]{0,19}$/.test(v)
        ) {
            errors.push(`Unknown template variable: ${v}`);
        }
    }
    if (kind === "otp" && !used.includes("code")) {
        errors.push("OTP template must include {{code}}");
    }
    return errors;
};

export const renderTemplate = (body, ctx = {}) =>
    String(body ?? "").replace(VAR_RE, (_, name) => {
        if (name.startsWith("vars.")) {
            return cleanPlainText(ctx.vars?.[name.slice(5)], 80);
        }
        return cleanPlainText(ctx[name], 80);
    });
