#!/usr/bin/env python3
"""
Sync — Light Theme Generator
Finds hardcoded dark colors in src/styles/*.css and generates light variants in src/styles/light-theme.css.
Applies only when <html data-theme="light"> is set. Usage (from the frontend directory):
    python3 scripts/build-light-theme.py
"""
import colorsys, importlib.util, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STYLES = ROOT / "src" / "styles"
OUT = STYLES / "light-theme.css"
SKIP = {"business-theme.css", "light-theme.css", "light-tuning.css", "admin-next.css", "nav-next.css"}

spec = importlib.util.spec_from_file_location("bt", ROOT / "scripts" / "build-business-theme.py")
bt = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bt)

ATTR = 'data-theme="light"'
COLOR_PROPS = {"color", "fill", "stroke", "caret-color", "-webkit-text-fill-color", "text-decoration-color"}


def parse_num(v):
    return float(v)


def conv(r, g, b, prop, a=None):
    """Maps a color → light variant. None means unchanged."""
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    hd = h * 360
    is_text = prop in COLOR_PROPS
    # Leave black (shadows/scrims) unchanged
    if l < 0.02:
        return None
    # White / near-white neutral
    if l > 0.8 and s < 0.5 and not (68 <= hd <= 205 and s > 0.5):
        if is_text or prop.startswith("border") or prop in ("outline", "outline-color"):
            return (13, 43, 33)   # Dark greenish text
        return (6, 52, 36)        # Subtle tint (hover/fill) — low alpha
    # Dark background → light surface
    if l < 0.3 and not is_text:
        nl = 1 - l * 0.35 - 0.0
        nl = min(0.985, max(0.9, nl))
        ns = min(s, 0.35) if (68 <= hd <= 205) else min(s, 0.25)
        nr, ng, nb = colorsys.hls_to_rgb(h, nl, ns)
        return (round(nr * 255), round(ng * 255), round(nb * 255))
    # Leave dark text (on-brand) unchanged
    if l < 0.3 and is_text:
        return None
    # Medium gray / muted text
    if is_text and s < 0.45 and l >= 0.3:
        nr, ng, nb = colorsys.hls_to_rgb(h, 0.34 if l > 0.55 else l, min(s, 0.25))
        return (round(nr * 255), round(ng * 255), round(nb * 255))
    # Bright accent text → darken for contrast
    if is_text and l > 0.4:
        nr, ng, nb = colorsys.hls_to_rgb(h, 0.27 if 68 <= hd <= 205 else 0.38, max(s, 0.6))
        return (round(nr * 255), round(ng * 255), round(nb * 255))
    return None


HEX = re.compile(r"(?<!url\()#([0-9a-fA-F]{6})\b")
NUM = r"(\d+(?:\.\d+)?)"
RGB = re.compile(r"rgba?\(\s*" + NUM + r"\s*,\s*" + NUM + r"\s*,\s*" + NUM + r"\s*(?:,\s*([\d.]+%?)\s*)?\)")


def map_value(prop, v):
    # Careful: don't alter accent gradient buttons
    if "gradient" in v and prop.startswith("background") and re.search(r"#00ed64|#4ee58a|#2fd3a8|#b6f34d", v, re.I):
        return v
    if "url(" in v:
        return v
    def hx(m):
        x = m.group(1)
        c = conv(int(x[0:2], 16), int(x[2:4], 16), int(x[4:6], 16), prop)
        return m.group(0) if c is None else "#%02x%02x%02x" % c
    def rg(m):
        c = conv(float(m.group(1)), float(m.group(2)), float(m.group(3)), prop)
        if c is None:
            return m.group(0)
        a = m.group(4)
        return "rgb(%d, %d, %d)" % c if a is None else "rgba(%d, %d, %d, %s)" % (c + (a,))
    return RGB.sub(rg, HEX.sub(hx, v))


def main():
    order = re.findall(r'@import\s+"\./styles/([^"]+)"', (ROOT / "src/index.css").read_text(encoding="utf-8"))
    files = [STYLES / n for n in order if n not in SKIP and (STYLES / n).exists()]
    rules = []
    for p in files:
        r, _ = bt.parse_css(bt.strip_comments(p.read_text(encoding="utf-8")))
        rules += r
    lines, cur, n_rules = [], (), 0

    def open_ctx(new):
        nonlocal cur
        c = 0
        while c < len(cur) and c < len(new) and cur[c] == new[c]:
            c += 1
        for _ in range(len(cur) - c):
            lines.append("}")
        for x in new[c:]:
            lines.append(x + " {")
        cur = new

    def prefix(sel):
        out = []
        for s in bt.split_top(sel, ","):
            s = s.strip()
            if not s:
                continue
            m = re.match(r"^(html|:root)(?![\w-])", s)
            if m:
                out.append("%s[%s]%s" % (m.group(1), ATTR, s[m.end():]))
            else:
                out.append("html[%s] %s" % (ATTR, s))
        return ",\n".join(out)

    for r in rules:
        if any(k.endswith("background-clip") and v.strip() == "text" for k, v in r.decls):
            continue  # Gradient text (background-clip:text) is tuned manually
        if r.sel in (":root",) and not r.ctx:
            continue  # Variables are hand-written separately (light-tuning.css)
        ds = []
        for prop, val in r.decls:
            if prop.startswith("--") or prop in ("box-shadow", "text-shadow", "filter", "-webkit-box-shadow"):
                continue
            if "avatar-fallback" in r.sel or "story" in r.sel or "media-player" in r.sel or "viewer" in r.sel or "lightbox" in r.sel or "video" in r.sel:
                continue
            nv = map_value(prop, val)
            if nv != val:
                ds.append((prop, nv))
        if not ds:
            continue
        open_ctx(r.ctx)
        lines.append("%s {\n%s\n}" % (prefix(r.sel), "\n".join("    %s: %s;" % d for d in ds)))
        n_rules += 1
    open_ctx(())
    head = ("/* Sync — Light থিম [স্বয়ংক্রিয়ভাবে তৈরি — scripts/build-light-theme.py] */\n")
    OUT.write_text(head + "\n".join(lines) + "\n", encoding="utf-8")
    print("rules:", n_rules, "size: %.1f KB" % (OUT.stat().st_size / 1024))


if __name__ == "__main__":
    main()
