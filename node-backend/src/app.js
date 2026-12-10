import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import express from "express";
import mongoose from "mongoose";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { ApiError } from "./utils/ApiError.js";
import apiRouter from "./routes/index.js";
import { apiLimiter } from "./middlewares/rateLimit.middleware.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

const isProd = () =>
    process.env.NODE_ENV === "production" || Boolean(process.env.RENDER);

// ---------- proxy ----------
if (process.env.TRUST_PROXY) {
    const v = process.env.TRUST_PROXY;
    app.set(
        "trust proxy",
        /^\d+$/.test(v) ? Number(v) : v === "true" ? true : v
    );
} else if (process.env.RENDER) {
    app.set("trust proxy", 1);
}

// ---------- CORS ----------
// Frontend and backend run on the same Render service/origin, while also supporting RENDER_EXTERNAL_URL and FRONTEND_URL
export const allowedOrigins = [
    ...(process.env.FRONTEND_URL || "").split(","),
    process.env.RENDER_EXTERNAL_URL || ""
]
    .map(u => u.trim().replace(/\/+$/, ""))
    .filter(Boolean);

export const corsOptions = {
    origin: (origin, callback) => {
        if (
            !origin ||
            allowedOrigins.length === 0 ||
            allowedOrigins.includes(origin)
        ) {
            return callback(null, true);
        }
        return callback(null, false);
    },
    credentials: true
};

// ---------- Security (helmet + CSP) ----------
const originOf = url => {
    try {
        return new URL(url).origin;
    } catch {
        return null;
    }
};
const pythonOrigin = originOf(process.env.PYTHON_SERVICE_URL);
// Contact page form POSTs directly from the browser to the Email Sender API.
// Without this origin in connect-src, the browser blocks the request (email isn't sent, yet the form shows "sent").
// Contact form POSTs directly to the Vercel serverless receiver.
const DEFAULT_EMAIL_SENDER_URL = "https://email-sender-vercel-receiver.vercel.app";
const emailSenderOrigin = originOf(
    process.env.EMAIL_SENDER_URL || DEFAULT_EMAIL_SENDER_URL
);
const allowInlineScripts = process.env.ALLOW_INLINE_SCRIPTS === "true";

app.use(
    helmet({
        contentSecurityPolicy: {
            useDefaults: true,
            directives: {
                "default-src": ["'self'"],
                "script-src": allowInlineScripts
                    ? ["'self'", "'unsafe-inline'"]
                    : ["'self'"],
                "script-src-attr": allowInlineScripts
                    ? ["'unsafe-inline'"]
                    : ["'none'"],
                "style-src": [
                    "'self'",
                    "'unsafe-inline'",
                    "https://fonts.googleapis.com"
                ],
                "font-src": ["'self'", "data:", "https://fonts.gstatic.com"],
                "img-src": [
                    "'self'",
                    "data:",
                    "blob:",
                    "https://res.cloudinary.com",
                    // Link preview thumbnails (og:image) can come from any https site
                    "https:"
                ],
                "media-src": ["'self'", "blob:", "https://res.cloudinary.com"],
                "connect-src": [
                    "'self'",
                    "ws:",
                    "wss:",
                    "https://api.cloudinary.com",
                    // Saving wallpapers/images to device uses fetch(); without this, CSP blocks it and forces repeated downloads
                    "https://res.cloudinary.com",
                    ...(pythonOrigin ? [pythonOrigin] : []),
                    ...(emailSenderOrigin ? [emailSenderOrigin] : [])
                ],
                "upgrade-insecure-requests": isProd() ? [] : null
            }
        }
    })
);
app.use(cors(corsOptions));
app.use(express.json({ limit: "64kb" }));
app.use(express.urlencoded({ extended: true, limit: "64kb" }));
app.use(cookieParser());

// For waking Render cold starts, UptimeRobot pings, and serving runtime public config to the frontend
const healthHandler = (_req, res) => {
    // Android app's offline page (https://localhost origin) reads the real status here to detect when the server wakes up.
    // Open CORS on this endpoint only; no cookies/credentials are sent and no secrets are returned.
    res.set({
        "Access-Control-Allow-Origin": "*",
        "Cross-Origin-Resource-Policy": "cross-origin",
        "Cache-Control": "no-store"
    });
    res.status(200).json({
        ok: true,
        service: "sync-node-backend",
        dbConnected: mongoose.connection.readyState === 1,
        pythonServiceUrl: process.env.PYTHON_SERVICE_URL || "",
        cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
        // Whether both PYTHON_SERVICE_URL and MAIL_RELAY_SECRET are set for OTP emails (secret itself is never exposed)
        mailRelayConfigured: Boolean(
            process.env.PYTHON_SERVICE_URL && process.env.MAIL_RELAY_SECRET
        ),
        timestamp: new Date().toISOString()
    });
};
// Keep "/health" for legacy pings (Render health check, UptimeRobot, Android offline page);
// "/api/v1/health" is the modern route matching the Python service's naming
app.get("/health", healthHandler);
app.get("/api/v1/health", healthHandler);

// ---------- Android App Links ----------
// Android checks this file to verify that the Sync app is authorized to open https://<domain>/u/<username> links.
// Express static skips ".well-known" (dot-folders), so serve it via a dedicated route.
// fingerprint = SHA-256 of mobile/debug.keystore (APKs are signed with this key).
// If signing with a different key, set ANDROID_CERT_SHA256 (comma-separated for multiple) in env.
const DEFAULT_ANDROID_CERT_SHA256 =
    "CA:A9:3B:D1:CA:4B:E4:E1:79:A0:CD:34:17:9F:37:87:F4:17:AD:04:F3:EB:82:70:FF:F2:77:A4:BD:BC:5C:F5";
app.get("/.well-known/assetlinks.json", (_req, res) => {
    const fingerprints = (
        process.env.ANDROID_CERT_SHA256 || DEFAULT_ANDROID_CERT_SHA256
    )
        .split(",")
        .map(f => f.trim().toUpperCase())
        .filter(Boolean);
    res.set("Cache-Control", "public, max-age=3600");
    res.status(200).json([
        {
            relation: ["delegate_permission/common.handle_all_urls"],
            target: {
                namespace: "android_app",
                package_name: process.env.ANDROID_PACKAGE_NAME || "com.sync.chat",
                sha256_cert_fingerprints: fingerprints
            }
        }
    ]);
});

// ---------- API ----------
app.use("/api/v1", apiLimiter, apiRouter);
app.use("/api/v1", (_req, res) => {
    res.status(404).json({
        success: false,
        statusCode: 404,
        message: "API route not found",
        errors: []
    });
});

// ---------- Frontend (serve Vite build from the same Render Web Service) ----------
const resolveFrontendDir = () => {
    if (process.env.FRONTEND_DIR) {
        return path.resolve(process.env.FRONTEND_DIR);
    }
    return path.resolve(__dirname, "../../frontend/dist");
};

const FRONTEND_DIR = resolveFrontendDir();
const INDEX_FILE = path.join(FRONTEND_DIR, "index.html");
const hasFrontend = fs.existsSync(INDEX_FILE);

if (hasFrontend) {
    app.use(
        express.static(FRONTEND_DIR, {
            index: "index.html",
            extensions: ["html"],
            setHeaders: (res, filePath) => {
                // Ensure service worker and manifest are never cached stale (otherwise updated push code won't reach devices)
                if (
                    filePath.endsWith(".html") ||
                    filePath.endsWith(`${path.sep}sw.js`) ||
                    filePath.endsWith(`${path.sep}service-worker.js`) ||
                    filePath.endsWith(`${path.sep}manifest.webmanifest`)
                ) {
                    res.setHeader("Cache-Control", "no-cache");
                } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
                    res.setHeader(
                        "Cache-Control",
                        "public, max-age=31536000, immutable"
                    );
                } else {
                    res.setHeader("Cache-Control", "public, max-age=3600");
                }
            }
        })
    );

    // React Router SPA fallback: serve index.html when directly opening /login, /chats, /stories, etc. in the browser
    app.use((req, res, next) => {
        if (req.method !== "GET" && req.method !== "HEAD") return next();
        if (path.extname(req.path)) return next();
        if (!req.accepts("html")) return next();
        res.sendFile("index.html", { root: FRONTEND_DIR });
    });
} else {
    console.warn(
        `[Sync Server] Frontend build not found at ${FRONTEND_DIR} (index.html নেই, 'npm run build' চালানো হয়েছে কিনা দেখো), শুধু API চলবে`
    );
    app.get("/", (_req, res) => {
        res.status(200).json({
            ok: true,
            service: "sync-node-backend",
            warning:
                "Frontend build (frontend/dist) not found. Make sure Render Build Command is set to: npm run build"
        });
    });
}

app.use((_req, res) => {
    res.status(404).json({
        success: false,
        statusCode: 404,
        message: "Not found",
        errors: []
    });
});

// ---------- Global error handler ----------
app.use((err, _req, res, next) => {
    if (res.headersSent) return next(err);

    let statusCode = 500;
    let message = "Internal Server Error";
    let errors = [];

    if (err instanceof ApiError) {
        statusCode = err.statusCode;
        message = err.message;
        errors = err.errors || [];
    } else if (err?.type === "entity.parse.failed") {
        statusCode = 400;
        message = "Invalid JSON body";
    } else if (err?.type === "entity.too.large") {
        statusCode = 413;
        message = "Request body is too large";
    } else if (err?.name === "ValidationError") {
        statusCode = 400;
        message = Object.values(err.errors || {})[0]?.message || "Invalid data";
    } else if (err?.name === "CastError") {
        statusCode = 400;
        message = "Invalid id";
    } else if (err?.code === 11000) {
        statusCode = 409;
        message = "Already exists";
    } else {
        console.error("[Unhandled Error]", err);
        if (!isProd()) message = err?.message || message;
    }

    res.status(statusCode).json({
        success: false,
        statusCode,
        message,
        errors
    });
});

export { app };
