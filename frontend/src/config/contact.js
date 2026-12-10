// Contact form -> Email Sender
// To change the key, update it here or set VITE_EMAIL_SENDER_KEY in frontend/.env.
// (Like any form-service key, this is visible in the browser; it only authorizes sending mail and is not a secret)
// Contact form API stays on the Vercel serverless receiver.
export const EMAIL_SENDER_BASE = "https://email-sender-vercel-receiver.vercel.app";
// The visible Email Sender brand link opens the full website hosted on Render.
export const EMAIL_SENDER_WEBSITE_URL = "https://email-sender-wy5o.onrender.com";
export const EMAIL_SENDER_SEND_URL = `${EMAIL_SENDER_BASE}/api/v1/mail/send`;
export const EMAIL_SENDER_PING_URL = `${EMAIL_SENDER_BASE}/api/v1/mail/ping`;

export const EMAIL_SENDER_KEY =
    import.meta.env.VITE_EMAIL_SENDER_KEY ||
    "Anubhab_email_sndr_096305c3faa26c2aa6c247d671f391ba";

// Email Sender badge logo (fallback if the first fails to load)
export const EMAIL_SENDER_LOGO =
    "https://res.cloudinary.com/khvkgpxq/image/upload/v1791965885/badge-logo-320.png";
export const EMAIL_SENDER_LOGO_FALLBACK =
    "https://res.cloudinary.com/khvkgpxq/image/upload/w_64,h_64,c_fit,f_auto,q_auto/v1791551108/badge-logo.png";
