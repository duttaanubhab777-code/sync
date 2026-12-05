import React, { useMemo, useState } from "react";
import {
    Check,
    Code2,
    Copy,
    ExternalLink,
    KeyRound,
    Send,
    Server,
    ShieldCheck,
    Terminal
} from "lucide-react";

const SHARED_DOCS_URL = (
    import.meta.env.VITE_SHARED_DOCS_URL ||
    "https://email-sender-shared-docs.duttaanubhab777.workers.dev"
).replace(/\/+$/, "");

const API_BASE_URL = (
    import.meta.env.VITE_BUSINESS_API_URL ||
    "https://sync-vercel-api.vercel.app"
).replace(/\/+$/, "");

const LANGS = [
    { id: "node", label: "Node.js" },
    { id: "fastapi", label: "FastAPI" },
    { id: "django", label: "Django" },
    { id: "php", label: "PHP" },
    { id: "go", label: "Go" },
    { id: "curl", label: "cURL" }
];

const ACTIONS = [
    {
        id: "otp",
        label: "Send OTP",
        where: "Paste inside your website's login / signup backend route where you normally send an OTP."
    },
    {
        id: "notification",
        label: "Send Alert",
        where: "Paste inside your backend order, payment, or security-alert handler."
    },
    {
        id: "check",
        label: "Check Sync User",
        where: "Paste in a small backend endpoint (e.g. POST /api/check-sync). If available is true, show a 'Get OTP on Sync' button on your frontend."
    }
];

const buildSnippet = (lang, action, baseUrl) => {
    const base = (baseUrl || API_BASE_URL).replace(/\/+$/, "");

    if (action === "check") {
        const url = `${base}/api/v1/check-recipient`;
        if (lang === "node") {
            return `// Backend route: POST /api/check-sync
const res = await fetch("${url}", {
  method: "POST",
  headers: {
    "Authorization": \`Bearer \${process.env.SYNC_API_KEY}\`,
    "Content-Type": "application/json"
  },
  body: JSON.stringify({ email: userEmail })
});
const { data } = await res.json();
// data.available === true -> show "Get OTP on Sync" on your page`;
        }
        if (lang === "fastapi") {
            return `import os, httpx
from fastapi import APIRouter

router = APIRouter()

@router.post("/api/check-sync")
async def check_sync(email: str):
    async with httpx.AsyncClient(timeout=5.0) as client:
        r = await client.post(
            "${url}",
            headers={"Authorization": f"Bearer {os.environ['SYNC_API_KEY']}"},
            json={"email": email},
        )
    return {"sync_available": r.json().get("data", {}).get("available", False)}`;
        }
        if (lang === "django") {
            return `import os, requests
from django.http import JsonResponse

def check_sync_view(request):
    email = request.POST.get("email", "")
    r = requests.post(
        "${url}",
        headers={"Authorization": f"Bearer {os.environ['SYNC_API_KEY']}"},
        json={"email": email},
        timeout=5,
    )
    return JsonResponse({
        "sync_available": r.json().get("data", {}).get("available", False)
    })`;
        }
        if (lang === "php") {
            return `<?php
$ch = curl_init("${url}");
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => [
        "Authorization: Bearer " . getenv("SYNC_API_KEY"),
        "Content-Type: application/json",
    ],
    CURLOPT_POSTFIELDS => json_encode(["email" => $userEmail]),
]);
$res = json_decode(curl_exec($ch), true);
$showSyncOption = $res["data"]["available"] ?? false;`;
        }
        if (lang === "go") {
            return `payload := []byte(fmt.Sprintf(\`{"email":%q}\`, userEmail))
req, _ := http.NewRequest("POST", "${url}", bytes.NewBuffer(payload))
req.Header.Set("Authorization", "Bearer "+os.Getenv("SYNC_API_KEY"))
req.Header.Set("Content-Type", "application/json")
resp, err := http.DefaultClient.Do(req)
// Response: {"success":true,"data":{"available":true}}`;
        }
        return `curl -X POST "${url}" \\
  -H "Authorization: Bearer $SYNC_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"email":"user@example.com"}'`;
    }

    const url = `${base}/api/v1/messages`;
    const bodyObj =
        action === "otp"
            ? {
                  to: { email: "user@example.com" },
                  kind: "otp",
                  code: "493021",
                  ttlSeconds: 300
              }
            : {
                  to: { email: "user@example.com" },
                  kind: "notification",
                  title: "Order #1042 Shipped",
                  text: "Your package is out for delivery and arrives today."
              };
    const jsonLine = JSON.stringify(bodyObj);

    if (lang === "node") {
        return `import crypto from "node:crypto";

// Call this from your backend server (never from browser JS)
await fetch("${url}", {
  method: "POST",
  headers: {
    "Authorization": \`Bearer \${process.env.SYNC_API_KEY}\`,
    "Content-Type": "application/json",
    "Idempotency-Key": crypto.randomUUID()
  },
  body: JSON.stringify(${JSON.stringify(bodyObj, null, 2)})
});`;
    }
    if (lang === "fastapi") {
        return `import os, uuid, httpx

async def send_via_sync(email: str${action === "otp" ? ", code: str" : ""}):
    async with httpx.AsyncClient(timeout=8.0) as client:
        r = await client.post(
            "${url}",
            headers={
                "Authorization": f"Bearer {os.environ['SYNC_API_KEY']}",
                "Idempotency-Key": str(uuid.uuid4()),
            },
            json=${
                action === "otp"
                    ? `{"to": {"email": email}, "kind": "otp", "code": code, "ttlSeconds": 300}`
                    : `{"to": {"email": email}, "kind": "notification", "title": "Order #1042 Shipped", "text": "Your package arrives today."}`
            },
        )
        return r.status_code == 202`;
    }
    if (lang === "django") {
        return `import os, uuid, requests

def send_via_sync(email${action === "otp" ? ", code" : ""}):
    r = requests.post(
        "${url}",
        headers={
            "Authorization": f"Bearer {os.environ['SYNC_API_KEY']}",
            "Idempotency-Key": str(uuid.uuid4()),
        },
        json=${
            action === "otp"
                ? `{"to": {"email": email}, "kind": "otp", "code": code, "ttlSeconds": 300}`
                : `{"to": {"email": email}, "kind": "notification", "title": "Order #1042 Shipped", "text": "Your package arrives today."}`
        },
        timeout=8,
    )
    return r.status_code == 202`;
    }
    if (lang === "php") {
        return `<?php
$ch = curl_init("${url}");
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => [
        "Authorization: Bearer " . getenv("SYNC_API_KEY"),
        "Content-Type: application/json",
        "Idempotency-Key: " . uniqid("sync_", true),
    ],
    CURLOPT_POSTFIELDS => json_encode(${
        action === "otp"
            ? `[\n        "to" => ["email" => $userEmail],\n        "kind" => "otp",\n        "code" => $otpCode,\n        "ttlSeconds" => 300,\n    ]`
            : `[\n        "to" => ["email" => $userEmail],\n        "kind" => "notification",\n        "title" => "Order #1042 Shipped",\n        "text" => "Your package arrives today.",\n    ]`
    }),
]);
$response = curl_exec($ch);`;
    }
    if (lang === "go") {
        return `body := []byte(\`${jsonLine}\`)
req, _ := http.NewRequest("POST", "${url}", bytes.NewBuffer(body))
req.Header.Set("Authorization", "Bearer "+os.Getenv("SYNC_API_KEY"))
req.Header.Set("Content-Type", "application/json")
req.Header.Set("Idempotency-Key", uuid.NewString())
resp, err := http.DefaultClient.Do(req)
// 202 Accepted -> delivered to the recipient's Sync account (no email is ever sent by Sync)`;
    }
    return `curl -X POST "${url}" \\
  -H "Authorization: Bearer $SYNC_API_KEY" \\
  -H "Content-Type: application/json" \\
  -H "Idempotency-Key: req-1001" \\
  -d '${jsonLine}'`;
};

export default function BusinessDocsPanel() {
    const [lang, setLang] = useState("node");
    const [action, setAction] = useState("otp");
    const [copied, setCopied] = useState(false);

    const activeAction = ACTIONS.find(a => a.id === action) || ACTIONS[0];

    const code = useMemo(
        () => buildSnippet(lang, action, API_BASE_URL),
        [lang, action]
    );

    const copyCode = async () => {
        try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // ignore
        }
    };

    return (
        <section className="sync-biz-card sync-docs-card">
            <div className="sync-biz-card-head">
                <span className="sync-biz-card-icon is-gold">
                    <Code2 size={20} />
                </span>
                <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap" }}>
                        <h3 style={{ margin: 0 }}>How to connect your website</h3>
                        <a
                            href={`${SHARED_DOCS_URL}/#sync-api`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                                padding: "6px 12px",
                                borderRadius: "999px",
                                fontSize: "12px",
                                fontWeight: 700,
                                textDecoration: "none",
                                background: "rgba(59, 130, 246, 0.16)",
                                color: "#60a5fa",
                                border: "1px solid rgba(59, 130, 246, 0.35)"
                            }}
                        >
                            <span>Full Developer Docs</span>
                            <ExternalLink size={13} />
                        </a>
                    </div>
                    <p>
                        Add Sync to any backend (Node.js, Python, PHP, Go) in 3 quick steps —
                        no SDK required.
                    </p>
                </div>
            </div>

            {/* ধাপ-ভিত্তিক পরিষ্কার নির্দেশিকা: কোড কোথায় বসাতে হবে */}
            <ol className="sync-docs-steps">
                <li>
                    <span className="sync-docs-step-num">1</span>
                    <div>
                        <strong>
                            <KeyRound size={13} /> Save your API key on your server
                        </strong>
                        <p>
                            Add <code>SYNC_API_KEY=sk_live_...</code> to your website&apos;s
                            backend <code>.env</code> file. Never put this key in frontend/browser
                            code.
                        </p>
                    </div>
                </li>
                <li>
                    <span className="sync-docs-step-num">2</span>
                    <div>
                        <strong>
                            <Server size={13} /> Paste the snippet in your backend route
                        </strong>
                        <p>
                            Call Sync wherever your server sends login OTPs or order alerts. If the
                            user is on Sync, they get an instant DM + push; otherwise Sync emails
                            them automatically.
                        </p>
                    </div>
                </li>
                <li>
                    <span className="sync-docs-step-num">3</span>
                    <div>
                        <strong>
                            <Send size={13} /> Optional: Show a &ldquo;Send via Sync&rdquo; button
                        </strong>
                        <p>
                            Want to show a Sync option only for Sync users? Call{" "}
                            <code>/api/v1/check-recipient</code> from your backend first — it
                            returns <code>{`{ available: true | false }`}</code>.
                        </p>
                    </div>
                </li>
            </ol>

            <div className="sync-docs-controls">
                <div className="sync-docs-tabs" role="tablist" aria-label="Message action">
                    {ACTIONS.map(a => (
                        <button
                            key={a.id}
                            type="button"
                            role="tab"
                            aria-selected={action === a.id}
                            className={`sync-docs-pill${action === a.id ? " is-active" : ""}`}
                            onClick={() => setAction(a.id)}
                        >
                            {a.label}
                        </button>
                    ))}
                </div>

                <p className="sync-docs-where">
                    <ShieldCheck size={14} />
                    <span>{activeAction.where}</span>
                </p>

                <div className="sync-docs-langs" role="tablist" aria-label="Backend language">
                    {LANGS.map(l => (
                        <button
                            key={l.id}
                            type="button"
                            role="tab"
                            aria-selected={lang === l.id}
                            className={`sync-docs-lang${lang === l.id ? " is-active" : ""}`}
                            onClick={() => setLang(l.id)}
                        >
                            {l.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="sync-docs-codewrap">
                <div className="sync-docs-codebar">
                    <span className="sync-docs-endpoint">
                        <Terminal size={13} />
                        <strong>{LANGS.find(l => l.id === lang)?.label}</strong>
                        <small>
                            {action === "check"
                                ? "POST /api/v1/check-recipient"
                                : "POST /api/v1/messages"}
                        </small>
                    </span>
                    <button
                        type="button"
                        className={`sync-sender-copy-btn${copied ? " is-copied" : ""}`}
                        onClick={copyCode}
                    >
                        {copied ? <Check size={13} /> : <Copy size={13} />}
                        <span>{copied ? "Copied" : "Copy code"}</span>
                    </button>
                </div>
                <pre className="sync-docs-pre">
                    <code>{code}</code>
                </pre>
            </div>
        </section>
    );
}
