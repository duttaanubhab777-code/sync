# Sync Business API, Domain Verification & Theme Server Guide

Complete reference for Sync's Business Messaging API (`sync-vercel-api`), first-party Email Sender integration, Domain Verification for dedicated verified chats, and the external Dedicated Theme Server (`THEME_SERVICE_URL`).

## Production Domains

| Service | Base URL |
|---|---|
| **Sync Real-Time App (Render)** | `https://sync-5lfm.onrender.com` |
| **Sync Business API (Vercel)** | `https://sync-vercel-api.vercel.app` |
| **Email Sender Dashboard** | `https://email-sender-wy5o.onrender.com` |
| **Dedicated Theme Server** | `THEME_SERVICE_URL` (e.g. `https://<your-themes>.vercel.app`) |

## Vercel Business API Endpoints (`5/12` Functions)

| Endpoint | Auth | Description |
|---|---|---|
| `GET /api/v1/health` | Public | Returns DB status and active feature flags (`perMessageBrand`, `brandLogo`, `templateFallback`, `platformLimits`, `themes`, `appLinks`, `ownSender`) |
| `GET /api/v1/themes` | Public | Returns all 25 unified card themes with `ETag` / `304 Not Modified` |
| `GET /api/v1/check-recipient?email=...` | Bearer Key | Checks if an email is registered on Sync |
| `POST /api/v1/messages` | Bearer Key | Sends OTP or Business cards with pinned theme snapshot, `cardContent`, and HTTPS-only CTA |
| `POST /api/v1/app-links` | `SYNC_PROVISIONING_KEY` | Scoped provisioning endpoint for Email Sender app linking, domain verification, and delete-revocation |

## Own Verified Chat & Domain Verification Flow

1. App owner clicks **Request Verification** in Email Sender OTP Studio.
2. Owner hosts `sync-verify=<token>` at `https://<domain>/.well-known/sync-verify.txt` (or DNS TXT at `_sync-verify.<domain>`).
3. Sync verifies the domain with SSRF protection (blocks `localhost`, private IPs, and non-HTTPS URLs).
4. Sync Super Admin approves the request under **Admin → Business → OTP Apps**.
5. Sync provisions or adopts a platform-owned `BusinessSender` (`isPlatformProvisioned: true`) and routes future OTPs to the app's own dedicated chat with its logo, gold Sync Verified badge, full customized `cardContent`, and CTA button—plus a one-time move notice in the Email Sender chat.

## Security Guarantees
- **Zero raw HTML/CSS** in Sync cards — only whitelisted `#RRGGBB` palette tokens and sanitized plain text.
- **Unverified apps** stay inside the shared *Email Sender* chat with `SYNC_ENABLE_BRAND_LOGO=false`.
- **CTA URLs** are strictly validated to `https://` only.
- **Zero cronjobs** — all rate-limit counters use MongoDB TTL indexes and theme lookups use lazy in-memory caching with automatic fallback.
