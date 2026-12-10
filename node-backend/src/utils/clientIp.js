import net from "node:net";

// Render (and Cloudflare) sit behind multiple proxies, so req.ip is often an internal
// private hop (10.x.x.x). Extracts the real public client IP here.

// "::ffff:1.2.3.4" -> "1.2.3.4", strip port/whitespace
export const normalizeIp = raw => {
    let ip = String(raw ?? "").trim();
    if (!ip) return "";
    ip = ip.replace(/^::ffff:/i, "");
    // "1.2.3.4:5678" (IPv4 + port)
    if (/^\d{1,3}(\.\d{1,3}){3}:\d+$/.test(ip)) ip = ip.split(":")[0];
    // "[2001:db8::1]:443"
    const br = ip.match(/^\[([^\]]+)\](?::\d+)?$/);
    if (br) ip = br[1];
    return net.isIP(ip) ? ip : "";
};

// Returns true for private / loopback / link-local / CGNAT addresses (not real public IPs)
export const isPrivateIp = ip => {
    if (net.isIPv4(ip)) {
        const [a, b] = ip.split(".").map(Number);
        return (
            a === 10 ||
            a === 127 ||
            a === 0 ||
            (a === 172 && b >= 16 && b <= 31) ||
            (a === 192 && b === 168) ||
            (a === 169 && b === 254) ||
            (a === 100 && b >= 64 && b <= 127)
        );
    }
    if (net.isIPv6(ip)) {
        const v = ip.toLowerCase();
        return (
            v === "::1" ||
            v === "::" ||
            v.startsWith("fc") ||
            v.startsWith("fd") ||
            /^fe[89ab]/.test(v)
        );
    }
    return true;
};

const header = (req, name) => {
    const v = req.headers?.[name];
    return Array.isArray(v) ? v[0] : v;
};

// Real client IP resolution order:
//  1) Cloudflare / Render headers (cf-connecting-ip, true-client-ip)
//  2) x-real-ip
//  3) First public IP in x-forwarded-for
//  4) Fallback to req.ip (used in local development)
export const getClientIp = req => {
    for (const name of ["cf-connecting-ip", "true-client-ip", "x-real-ip"]) {
        const ip = normalizeIp(header(req, name));
        if (ip && !isPrivateIp(ip)) return ip;
    }

    const xff = String(header(req, "x-forwarded-for") || "")
        .split(",")
        .map(normalizeIp)
        .filter(Boolean);
    const publicHop = xff.find(ip => !isPrivateIp(ip));
    if (publicHop) return publicHop;

    return (
        normalizeIp(req.ip) ||
        normalizeIp(req.socket?.remoteAddress) ||
        xff[0] ||
        null
    );
};
