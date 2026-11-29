import React, { useMemo, useState } from "react";
import { Check, Code2, Copy, Globe, Terminal } from "lucide-react";

const STORAGE_KEY = "sync_biz_api_base_url";
const DEFAULT_BASE = "https://YOUR-SYNC-API.vercel.app";

const LANGS = [
    { id: "node", label: "Node.js" },
    { id: "fastapi", label: "Python (FastAPI)" },
    { id: "django", label: "Python (Django)" },
    { id: "php", label: "PHP" },
    { id: "go", label: "Go" },
    { id: "curl", label: "cURL" }
];

const ACTIONS = [
    { id: "otp", label: "Send OTP" },
    { id: "notification", label: "Send Alert / Update" },
    { id: "check", label: "Check Sync User" }
];

const buildSnippet = (lang, action, baseUrl) => {
    const base = (baseUrl || DEFAULT_BASE).replace(/\/+$/, "");

    if (action === "check") {
        const url = `${base}/api/v1/check-recipient`;
        if (lang === "node") {
            return `// Backend check: show "Get OTP on Sync" only if available === true
const res = await fetch("${url}", {
  method: "POST",
  headers: {
    "Authorization": \`Bearer \${process.env.SYNC_API_KEY}\`,
    "Content-Type": "application/json"
  },
  body: JSON.stringify({ email: userEmail })
});
const { data } = await res.json();
// data.available -> true | false`;
        }
        if (lang === "fastapi") {
            return `import os, httpx
from fastapi import APIRouter

router = APIRouter()

@router.post("/auth/check-sync")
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
    available = r.json().get("data", {}).get("available", False)
    return JsonResponse({"sync_available": available})`;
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
// Parse {"success":true,"data":{"available":true}}`;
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
// 202 Accepted -> delivered to Sync (or email fallback automatically)`;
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
    const [baseUrl, setBaseUrl] = useState(() => {
        try {
            return localStorage.getItem(STORAGE_KEY) || DEFAULT_BASE;
        } catch {
            return DEFAULT_BASE;
        }
    });
    const [copied, setCopied] = useState(false);

    const code = useMemo(
        () => buildSnippet(lang, action, baseUrl),
        [lang, action, baseUrl]
    );

    const handleBaseChange = e => {
        const next = e.target.value;
        setBaseUrl(next);
        try {
            localStorage.setItem(STORAGE_KEY, next);
        } catch {
            // ignore
        }
    };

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
                <span className="sync-biz-card-icon">
                    <Code2 size={20} />
                </span>
                <div>
                    <h3>Quick Integration (Any Backend)</h3>
                    <p>
                        One standard HTTPS JSON API — works with Node.js, Python (FastAPI / Django),
                        PHP, Go, or any server without installing an SDK.
                    </p>
                </div>
            </div>

            <div className="sync-field">
                <label htmlFor="sync-biz-api-url">Your Vercel Delivery API URL</label>
                <div className="sync-input-icon">
                    <Globe size={16} />
                    <input
                        id="sync-biz-api-url"
                        type="url"
                        value={baseUrl}
                        onChange={handleBaseChange}
                        placeholder={DEFAULT_BASE}
                    />
                </div>
            </div>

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

            <div className="sync-docs-codewrap">
                <div className="sync-docs-codebar">
                    <span>
                        <Terminal size={13} />
                        {LANGS.find(l => l.id === lang)?.label} ·{" "}
                        {action === "check" ? "POST /api/v1/check-recipient" : "POST /api/v1/messages"}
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
