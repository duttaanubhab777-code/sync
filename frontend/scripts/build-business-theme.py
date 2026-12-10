#!/usr/bin/env python3
"""
Sync — Business Theme Generator
=============================================================================
Finds all green/teal/lime/cyan colors in src/styles/*.css and remaps them to
the yellow palette, generating src/styles/business-theme.css.

The theme applies only when <html data-skin="business"> is set (Business accounts).
The standard user UI remains completely unchanged.

Usage (from the frontend directory):
    python3 scripts/build-business-theme.py

Re-run this script whenever adding new green colors or editing CSS to update
the yellow theme. For manual color overrides, add them to the TUNING block below
(appended at the very end).
"""
import colorsys
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STYLES = ROOT / "src" / "styles"
INDEX = ROOT / "src" / "index.css"
OUT = STYLES / "business-theme.css"

# Exclude business-theme.css itself and non-theme files from input
SKIP_FILES = {"business-theme.css", "light-theme.css", "light-tuning.css"}

ATTR = 'data-skin="business"'

# ---------------------------------------------------------------------------
# Color mapping rules
#   hue 68°–205° (lime → green → teal → cyan) ⇒ yellow family (≈62° → 46°)
#   Darker shades shift slightly warmer (brown-black) so backgrounds don't look muddy greenish-yellow
# ---------------------------------------------------------------------------
H_MIN, H_MAX = 68.0, 205.0
S_MIN = 0.08


def map_rgb(r, g, b):
    """Takes 0-255 rgb and returns remapped (r, g, b); returns None if not green"""
    h, l, s = colorsys.rgb_to_hls(r / 255.0, g / 255.0, b / 255.0)
    hd = h * 360.0
    if s < S_MIN or not (H_MIN <= hd <= H_MAX):
        return None
    nh = 62.0 - (hd - 70.0) * 0.12
    nh -= 8.0 * (1.0 - min(l, 0.6) / 0.6)  # Shift warmer for darker shades
    nh = max(32.0, min(62.0, nh))
    # Mint border/line tint (130,255,190) becomes neutral white instead of a yellow haze
    if (round(r), round(g), round(b)) == (130, 255, 190):
        return 255, 255, 255
    if l < 0.3:
        ns = s * 0.10  # Dark backgrounds/panels: near-neutral black (easy on the eyes)
        nh = 45.0
    elif l > 0.85:
        ns = s * 0.20  # Near-white text
    elif s < 0.45:
        ns = s * 0.25  # Muted gray text/icons
    else:
        ns = min(1.0, 0.35 + s * 0.65)  # Bright accent: pure yellow
    nr, ng, nb = colorsys.hls_to_rgb(nh / 360.0, l, ns)
    return round(nr * 255), round(ng * 255), round(nb * 255)


HEX_RE = re.compile(r"(?<!url\()#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\b")
PCT_HEX_RE = re.compile(r"%23([0-9a-fA-F]{6})\b")
NUM = r"(\d+(?:\.\d+)?)"
RGB_RE = re.compile(
    r"rgba?\(\s*" + NUM + r"\s*,\s*" + NUM + r"\s*,\s*" + NUM + r"\s*(?:,\s*([\d.]+%?)\s*)?\)"
)


def _hex_to_rgb(hx):
    if len(hx) in (3, 4):
        hx = "".join(c * 2 for c in hx)
    return int(hx[0:2], 16), int(hx[2:4], 16), int(hx[4:6], 16), hx[6:8]


def _sub_hex(m):
    hx = m.group(1)
    r, g, b, a = _hex_to_rgb(hx)
    nm = map_rgb(r, g, b)
    if nm is None:
        return m.group(0)
    return "#%02x%02x%02x%s" % (nm + (a,))


def _sub_pct_hex(m):
    r, g, b, _ = _hex_to_rgb(m.group(1))
    nm = map_rgb(r, g, b)
    if nm is None:
        return m.group(0)
    return "%%23%02x%02x%02x" % nm


def _sub_rgb(m):
    r, g, b = float(m.group(1)), float(m.group(2)), float(m.group(3))
    nm = map_rgb(r, g, b)
    if nm is None:
        return m.group(0)
    a = m.group(4)
    if a is None:
        return "rgb(%d, %d, %d)" % nm
    return "rgba(%d, %d, %d, %s)" % (nm + (a,))


def map_value(v):
    v = HEX_RE.sub(_sub_hex, v)
    v = PCT_HEX_RE.sub(_sub_pct_hex, v)
    v = RGB_RE.sub(_sub_rgb, v)
    return v


# ---------------------------------------------------------------------------
# Minimal CSS parser (handles comments, strings, parentheses, nested @media/@supports)
# ---------------------------------------------------------------------------
def strip_comments(css):
    return re.sub(r"/\*.*?\*/", "", css, flags=re.S)


def scan_until(s, i, stops):
    """Scan from i until encountering any character in stops at depth 0"""
    depth = 0
    quote = None
    n = len(s)
    while i < n:
        c = s[i]
        if quote:
            if c == "\\":
                i += 2
                continue
            if c == quote:
                quote = None
        elif c in "\"'":
            quote = c
        elif c == "(":
            depth += 1
        elif c == ")":
            depth -= 1
        elif depth <= 0 and c in stops:
            return i
        i += 1
    return n


def match_brace(s, i):
    """Given s[i] == '{', return the index of the matching '}'"""
    depth = 0
    quote = None
    n = len(s)
    paren = 0
    while i < n:
        c = s[i]
        if quote:
            if c == "\\":
                i += 2
                continue
            if c == quote:
                quote = None
        elif c in "\"'":
            quote = c
        elif c == "(":
            paren += 1
        elif c == ")":
            paren -= 1
        elif paren <= 0 and c == "{":
            depth += 1
        elif paren <= 0 and c == "}":
            depth -= 1
            if depth == 0:
                return i
        i += 1
    raise ValueError("অমিল ব্রেস")


def split_top(s, sep):
    parts, last, i, n = [], 0, 0, len(s)
    while True:
        j = scan_until(s, last, sep)
        parts.append(s[last:j])
        if j >= n:
            break
        last = j + 1
    return parts


def parse_decls(body):
    out = []
    for chunk in split_top(body, ";"):
        chunk = chunk.strip()
        if not chunk or ":" not in chunk:
            continue
        k, v = chunk.split(":", 1)
        out.append((k.strip(), v.strip()))
    return out


class Rule:
    __slots__ = ("ctx", "sel", "decls")

    def __init__(self, ctx, sel, decls):
        self.ctx, self.sel, self.decls = ctx, sel, decls


def parse_css(css, ctx=(), rules=None, frames=None):
    if rules is None:
        rules, frames = [], {}
    i, n = 0, len(css)
    while i < n:
        while i < n and css[i].isspace():
            i += 1
        if i >= n:
            break
        j = scan_until(css, i, "{;")
        prelude = " ".join(css[i:j].split())
        if j >= n:
            break
        if css[j] == ";":
            i = j + 1  # @import / @charset
            continue
        k = match_brace(css, j)
        body = css[j + 1 : k]
        i = k + 1
        if prelude.startswith("@keyframes"):
            frames[prelude.split(" ", 1)[1].strip()] = body
        elif prelude.startswith("@media") or prelude.startswith("@supports"):
            parse_css(body, ctx + (prelude,), rules, frames)
        elif prelude.startswith("@"):
            continue  # @font-face, @-webkit-keyframes ...
        else:
            rules.append(Rule(ctx, prelude, parse_decls(body)))
    return rules, frames


# ---------------------------------------------------------------------------
# Generation
# ---------------------------------------------------------------------------
def family(prop):
    if prop.startswith("--"):
        return prop
    p = re.sub(r"^-(webkit|moz|ms|o)-", "", prop)
    return p.split("-")[0]


def prefix_selector(sel):
    out = []
    for s in split_top(sel, ","):
        s = s.strip()
        if not s:
            continue
        m = re.match(r"^(html|:root)(?![\w-])", s)
        if m:
            out.append("%s:where([%s])%s" % (m.group(1), ATTR, s[m.end():]))
        else:
            out.append(":where(html[%s]) %s" % (ATTR, s))
    return ",\n".join(out)


def read_inputs():
    files = [p for p in sorted(STYLES.glob("*.css")) if p.name not in SKIP_FILES]
    # Order: follows index.css @import order (later files override earlier ones)
    order = re.findall(r'@import\s+"\./styles/([^"]+)"', INDEX.read_text(encoding="utf-8"))
    by_name = {p.name: p for p in files}
    ordered = [by_name[n] for n in order if n in by_name]
    ordered += [p for p in files if p not in ordered]
    return ordered


# ---------------------------------------------------------------------------
# Semantic/status selectors: keep these original green (online, success, done, copied, tick, verified ...)
# ---------------------------------------------------------------------------
SEMANTIC_RE = re.compile(
    r"is-online|\.online\b|presence-dot|\.success\b|is-done|sync-cf-done|sync-cf-tick|trim-done"
    r"|is-copied|\.copied\b|is-available|notification-enable\.is-enabled|updates-ok|biz-ok-icon"
    r"|upload-saved|upc-saved|dashboard-live|\.typing\b|\.sync-tick|verified-badge|adm-chip\.seen"
)


def build_restore(rules):
    """Resolved values of green-based CSS variables from :root in base.css"""
    orig = {}
    for r in rules:
        if r.sel == ":root" and not r.ctx:
            for k, v in r.decls:
                if k.startswith("--") and k not in orig:
                    orig[k[2:]] = v
    restore = {n: v for n, v in orig.items() if map_value(v) != v or n in ("on-brand", "seen")}
    changed = True
    while changed:  # alias (e.g. --accent: var(--mongo))
        changed = False
        for n, v in orig.items():
            m = re.fullmatch(r"var\(--([\w-]+)\)", v.strip())
            if n not in restore and m and m.group(1) in restore:
                restore[n] = orig[m.group(1)]
                changed = True
    return restore


def unvar(val, restore):
    for _ in range(3):
        val = re.sub(
            r"var\(--([\w-]+)\s*(?:,[^)]*)?\)",
            lambda m: restore.get(m.group(1), m.group(0)),
            val,
        )
    return val


TUNING = r"""
/* ==========================================================================
   TUNING — হাতে ঠিক করা অংশ (জেনারেটর এটা বদলায় না, শুধু নিচে বসায়)
   ========================================================================== */
:root:where([data-skin="business"]) {
    color-scheme: dark;

    /* মূল হলুদ প্যালেট */
    --biz-yellow: #ffd60a;
    --biz-yellow-2: #ffe566;
    --biz-amber: #ffb300;
    --mongo: #ffd60a;
    --lime: #ffe566;
    --leaf: #ffc933;
    --teal: #ffbe1f;
    --cyan: #ffa800;
    --forest: #5c4300;

    --grad-brand: linear-gradient(120deg, #fff08a 0%, #ffd60a 40%, #ffc400 72%, #ffa800 100%);
    --grad-btn: linear-gradient(135deg, #ffd60a 0%, #ffcb1f 50%, #ffb800 100%);
    --grad-btn-hover: linear-gradient(135deg, #ffe34d 0%, #ffd84d 50%, #ffc933 100%);
    --grad-out: linear-gradient(135deg, #a67700 0%, #825c00 100%);
    --grad-soft: linear-gradient(135deg, rgba(255, 214, 10, 0.16), rgba(255, 168, 0, 0.12));

    --on-brand: #2a1e00;
    --seen: #8cf3ff;

    /* নিউট্রাল গাঢ় ব্যাকগ্রাউন্ড (চোখে আরাম) */
    --bg-0: #0c0c0d;
    --bg-1: #141415;
    --bg-2: #1c1c1e;
    --bg-3: #272729;
    --bg-chat: #0e0e0f;
    --line: rgba(255, 255, 255, 0.08);
    --line-strong: rgba(255, 255, 255, 0.17);
    --text: #f4f4f2;
    --text-2: #a9a9a4;
    --text-3: #75756f;

    /* Business পেজের নিজস্ব সোনালি ভেরিয়েবলও একই হলুদে মেলানো (styles/business.css) */
    --biz-gold: #ffd60a;
    --biz-gold-2: #fff08a;
    --biz-amber: #ffa800;
    --biz-rgb: 255, 214, 10;
    --biz-grad: linear-gradient(135deg, #fff08a 0%, #ffd60a 45%, #ffa800 100%);
    --biz-soft: linear-gradient(135deg, rgba(255, 214, 10, 0.18), rgba(255, 168, 0, 0.1));
    --biz-on: #2a1e00;
}

/* পেজের ব্যাকগ্রাউন্ডে খুব হালকা হলুদ আভা */
:where(html[data-skin="business"]) body {
    background:
        radial-gradient(900px 620px at 6% -10%, rgba(255, 214, 10, 0.06), transparent 62%),
        radial-gradient(1000px 720px at 104% 110%, rgba(255, 168, 0, 0.05), transparent 62%),
        var(--bg-0);
}

/* স্প্লাশ/লোডিং স্ক্রিন ও সব জায়গার লোগো: হলুদ লোগো */
:where(html[data-skin="business"]) img[src$="logo-mark.webp"] {
    content: url("/logo-mark-business.webp");
}

/* আপলোড প্রগ্রেস রিং (SVG gradient stop) */
:where(html[data-skin="business"]) .sync-upc-ring stop:nth-child(1) { stop-color: #fff08a; }
:where(html[data-skin="business"]) .sync-upc-ring stop:nth-child(2) { stop-color: #ffd60a; }
:where(html[data-skin="business"]) .sync-upc-ring stop:nth-child(3) { stop-color: #ffa800; }

/* ব্রাউজারের নিজস্ব কন্ট্রোল (checkbox, range, selection) */
:where(html[data-skin="business"]) ::selection {
    background: rgba(255, 214, 10, 0.32);
    color: #fff;
}
:where(html[data-skin="business"]) input,
:where(html[data-skin="business"]) textarea,
:where(html[data-skin="business"]) select {
    accent-color: #ffd60a;
    caret-color: #ffd60a;
}
"""


def main():
    inputs = read_inputs()
    all_rules, all_frames = [], {}
    for p in inputs:
        css = strip_comments(p.read_text(encoding="utf-8"))
        rules, frames = parse_css(css)
        all_rules += rules
        all_frames.update(frames)

    # 1) For any @keyframes containing green colors → create a yellow copy renamed to name-biz
    dirty_frames = {}
    for name, body in all_frames.items():
        mapped = map_value(body)
        if mapped != body:
            dirty_frames[name] = mapped

    def rename_anim(v):
        for name in dirty_frames:
            v = re.sub(r"(?<![\w-])%s(?![\w-])" % re.escape(name), name + "-biz", v)
        return v

    # 2) Compute new value for each declaration; mark changed ones as "dirty"
    restore = build_restore(all_rules)
    items = []  # (rule_index, prop, orig, new, key)
    dirty_keys = set()
    sem_rules = 0
    for ri, r in enumerate(all_rules):
        sem = bool(SEMANTIC_RE.search(r.sel))
        sem_rules += sem
        for prop, val in r.decls:
            if sem:
                new = unvar(val, restore)  # Keep hardcoded green as-is; resolve var(--mongo) to its underlying green
            else:
                new = map_value(val)
                if family(prop) == "animation":
                    new = rename_anim(new)
            key = (r.ctx, r.sel, family(prop))
            items.append((ri, prop, val, new, key))
            if new != val:
                dirty_keys.add(key)

    # 3) Output: preserve original order, emitting all declarations in dirty groups (including subsequent non-green overrides)
    per_rule = {}
    for ri, prop, val, new, key in items:
        if key in dirty_keys:
            per_rule.setdefault(ri, []).append((prop, new))

    lines = []
    cur_ctx = ()

    def open_ctx(new_ctx):
        nonlocal cur_ctx
        # Close/open blocks beyond the common prefix
        common = 0
        while common < len(cur_ctx) and common < len(new_ctx) and cur_ctx[common] == new_ctx[common]:
            common += 1
        for _ in range(len(cur_ctx) - common):
            lines.append("}")
        for c in new_ctx[common:]:
            lines.append(c + " {")
        cur_ctx = new_ctx

    emitted_rules = 0
    emitted_decls = 0
    for ri, r in enumerate(all_rules):
        decls = per_rule.get(ri)
        if not decls:
            continue
        open_ctx(r.ctx)
        body = "\n".join("    %s: %s;" % (p, v) for p, v in decls)
        lines.append("%s {\n%s\n}" % (prefix_selector(r.sel), body))
        emitted_rules += 1
        emitted_decls += len(decls)
    open_ctx(())

    # 4) keyframes
    frame_css = []
    for name, body in dirty_frames.items():
        frame_css.append("@keyframes %s-biz {%s}" % (name, body))

    header = (
        "/* ==========================================================================\n"
        "   Sync — Business থিম (হলুদ)   [স্বয়ংক্রিয়ভাবে তৈরি — হাতে বদলিও না]\n"
        "   উৎস: scripts/build-business-theme.py  ·  চালাও: python3 scripts/build-business-theme.py\n"
        "   শুধু <html data-skin=\"business\"> থাকলে প্রযোজ্য; সাধারণ ইউজারের UI অপরিবর্তিত।\n"
        "   ========================================================================== */\n"
    )
    out = header + "\n".join(lines) + "\n\n" + "\n".join(frame_css) + "\n" + TUNING
    OUT.write_text(out, encoding="utf-8")

    # 5) Verification: check that every green declaration is covered
    missing = 0
    for ri, prop, val, new, key in items:
        if new != val and key not in dirty_keys:
            missing += 1
    print("ইনপুট ফাইল      :", len(inputs))
    print("মোট rule        :", len(all_rules))
    print("হলুদ করা rule    :", emitted_rules, "| declaration:", emitted_decls)
    print("হলুদ keyframes   :", len(dirty_frames))
    print("সবুজ রাখা rule   :", sem_rules)
    print("আউটপুট          : %s (%.1f KB)" % (OUT.relative_to(ROOT), len(out.encode()) / 1024))
    if missing:
        print("সতর্কতা: কভার হয়নি", missing)
        sys.exit(1)


if __name__ == "__main__":
    main()
