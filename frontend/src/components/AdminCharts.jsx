import React, { useEffect, useMemo, useRef, useState, useId } from "react";

// ---------------------------------------------------------------------------
// Lightweight SVG charts (zero dependencies → small bundle, no lag)
// Animations: transform/opacity/stroke-dashoffset only (GPU-friendly)
// ---------------------------------------------------------------------------

const fmt = n => (Number(n) || 0).toLocaleString();
const shortDay = iso => {
    const d = new Date(iso + "T00:00:00");
    return Number.isNaN(d.getTime())
        ? iso
        : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

// Counts up from 0 (on initial mount and whenever the value changes)
export function useCountUp(value, duration = 900) {
    const target = Number(value) || 0;
    const [shown, setShown] = useState(0);
    const fromRef = useRef(0);
    useEffect(() => {
        const reduce =
            window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduce) {
            setShown(target);
            return undefined;
        }
        const from = fromRef.current;
        const t0 = performance.now();
        let raf;
        const tick = now => {
            const p = Math.min(1, (now - t0) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            setShown(Math.round(from + (target - from) * eased));
            if (p < 1) raf = requestAnimationFrame(tick);
            else fromRef.current = target;
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [target, duration]);
    return shown;
}

export const CountUp = ({ value, placeholder = "—" }) => {
    const v = useCountUp(value);
    if (value === undefined || value === null) return <>{placeholder}</>;
    return <>{fmt(v)}</>;
};

// Smooth (Catmull-Rom → Bezier) path
function smoothPath(pts) {
    if (pts.length < 2) return "";
    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i - 1] || pts[i];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[i + 2] || p2;
        const c1x = p1[0] + (p2[0] - p0[0]) / 6;
        const c1y = p1[1] + (p2[1] - p0[1]) / 6;
        const c2x = p2[0] - (p3[0] - p1[0]) / 6;
        const c2y = p2[1] - (p3[1] - p1[1]) / 6;
        d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2[0]} ${p2[1]}`;
    }
    return d;
}

// Mini sparkline trend (inside stat cards)
export const Sparkline = ({ data = [], color = "var(--tone)" }) => {
    const id = useId().replace(/:/g, "");
    const w = 120;
    const h = 34;
    const pts = useMemo(() => {
        if (!data.length) return [];
        const max = Math.max(...data, 1);
        return data.map((v, i) => [
            (i / Math.max(data.length - 1, 1)) * w,
            h - 4 - (v / max) * (h - 10)
        ]);
    }, [data]);
    if (pts.length < 2) return null;
    const line = smoothPath(pts);
    return (
        <svg className="adm-spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
            <defs>
                <linearGradient id={`sp${id}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity="0.38" />
                    <stop offset="100%" stopColor={color} stopOpacity="0" />
                </linearGradient>
            </defs>
            <path d={`${line} L ${w} ${h} L 0 ${h} Z`} fill={`url(#sp${id})`} />
            <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" pathLength="1" className="adm-draw" />
        </svg>
    );
};

// Yesterday vs. today comparison → ▲ +x% badge
export const Delta = ({ data = [] }) => {
    if (data.length < 4) return null;
    const half = Math.floor(data.length / 2);
    const prev = data.slice(0, half).reduce((a, b) => a + b, 0);
    const cur = data.slice(half).reduce((a, b) => a + b, 0);
    if (!prev && !cur) return <span className="adm-delta is-flat">— 0%</span>;
    const pct = prev ? Math.round(((cur - prev) / prev) * 100) : 100;
    const cls = pct > 0 ? "is-up" : pct < 0 ? "is-down" : "is-flat";
    return (
        <span className={`adm-delta ${cls}`} title="Last 7 days vs previous 7 days">
            {pct > 0 ? "▲" : pct < 0 ? "▼" : "•"} {Math.abs(pct)}%
        </span>
    );
};

// Large interactive area chart (tooltip on touch/hover)
export const AreaChart = ({ days = [], series = [], height = 210 }) => {
    const id = useId().replace(/:/g, "");
    const wrapRef = useRef(null);
    const [hover, setHover] = useState(null);
    const W = 600;
    const H = height;
    const pad = { l: 30, r: 10, t: 14, b: 24 };
    const n = days.length;

    const { max, geo } = useMemo(() => {
        const mx = Math.max(1, ...series.flatMap(s => s.data));
        const niceMax = mx <= 4 ? 4 : Math.ceil(mx / 4) * 4;
        const x = i => pad.l + (i / Math.max(n - 1, 1)) * (W - pad.l - pad.r);
        const y = v => pad.t + (1 - v / niceMax) * (H - pad.t - pad.b);
        return {
            max: niceMax,
            geo: series.map(s => ({
                ...s,
                pts: s.data.map((v, i) => [x(i), y(v)])
            }))
        };
    }, [series, n, H]);

    if (!n) return <div className="adm-empty">No data yet</div>;

    const onMove = e => {
        const rect = wrapRef.current?.getBoundingClientRect();
        if (!rect) return;
        const cx = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
        const xv = (cx / rect.width) * W;
        const i = Math.round(((xv - pad.l) / (W - pad.l - pad.r)) * (n - 1));
        setHover(Math.max(0, Math.min(n - 1, i)));
    };
    const hx = hover === null ? 0 : pad.l + (hover / Math.max(n - 1, 1)) * (W - pad.l - pad.r);
    const ticks = [0, 0.25, 0.5, 0.75, 1];

    return (
        <div
            className="adm-chart"
            ref={wrapRef}
            onMouseMove={onMove}
            onTouchStart={onMove}
            onTouchMove={onMove}
            onMouseLeave={() => setHover(null)}
            onTouchEnd={() => setTimeout(() => setHover(null), 1200)}
        >
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Trend chart">
                <defs>
                    {geo.map((s, k) => (
                        <linearGradient key={k} id={`ar${id}${k}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={s.color} stopOpacity="0.34" />
                            <stop offset="100%" stopColor={s.color} stopOpacity="0" />
                        </linearGradient>
                    ))}
                </defs>
                {ticks.map(t => {
                    const yy = pad.t + (1 - t) * (H - pad.t - pad.b);
                    return (
                        <g key={t}>
                            <line x1={pad.l} x2={W - pad.r} y1={yy} y2={yy} className="adm-grid" />
                            <text x={pad.l - 6} y={yy + 3.5} textAnchor="end" className="adm-axis">
                                {Math.round(max * t)}
                            </text>
                        </g>
                    );
                })}
                {days.map((d, i) =>
                    i % 2 === 0 || n < 8 ? (
                        <text
                            key={d}
                            x={pad.l + (i / Math.max(n - 1, 1)) * (W - pad.l - pad.r)}
                            y={H - 6}
                            textAnchor="middle"
                            className="adm-axis"
                        >
                            {shortDay(d)}
                        </text>
                    ) : null
                )}
                {geo.map((s, k) => {
                    const line = smoothPath(s.pts);
                    const baseY = H - pad.b;
                    return (
                        <g key={k}>
                            <path
                                d={`${line} L ${s.pts[n - 1][0]} ${baseY} L ${s.pts[0][0]} ${baseY} Z`}
                                fill={`url(#ar${id}${k})`}
                                className="adm-fade"
                            />
                            <path d={line} fill="none" stroke={s.color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" pathLength="1" className="adm-draw" />
                        </g>
                    );
                })}
                {hover !== null && (
                    <g>
                        <line x1={hx} x2={hx} y1={pad.t} y2={H - pad.b} className="adm-cursor" />
                        {geo.map((s, k) => (
                            <circle key={k} cx={s.pts[hover][0]} cy={s.pts[hover][1]} r="4.5" fill="var(--bg-1)" stroke={s.color} strokeWidth="2.5" />
                        ))}
                    </g>
                )}
            </svg>
            {hover !== null && (
                <div
                    className="adm-tip"
                    style={{
                        left: `${(hx / W) * 100}%`,
                        transform: `translateX(${hx / W > 0.7 ? "-105%" : hx / W < 0.25 ? "5%" : "-50%"})`
                    }}
                >
                    <b>{shortDay(days[hover])}</b>
                    {geo.map((s, k) => (
                        <span key={k}>
                            <i style={{ background: s.color }} />
                            {s.label}: <strong>{fmt(s.data[hover])}</strong>
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
};

// Daily bar chart (grows upward from the baseline)
export const BarChart = ({ days = [], data = [], color = "var(--mongo)", height = 170 }) => {
    const [hover, setHover] = useState(null);
    if (!days.length) return <div className="adm-empty">No data yet</div>;
    const max = Math.max(1, ...data);
    const total = data.reduce((a, b) => a + b, 0);
    return (
        <div className="adm-bars" style={{ height }}>
            {data.map((v, i) => (
                <button
                    type="button"
                    key={days[i]}
                    className={`adm-bar ${hover === i ? "is-hover" : ""} ${i === data.length - 1 ? "is-today" : ""}`}
                    onMouseEnter={() => setHover(i)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(i)}
                    onBlur={() => setHover(null)}
                    onClick={() => setHover(h => (h === i ? null : i))}
                    aria-label={`${shortDay(days[i])}: ${fmt(v)}`}
                >
                    <span className="adm-bar-tip">
                        {shortDay(days[i])} · {fmt(v)}
                    </span>
                    <span className="adm-bar-col">
                        <span
                            style={{
                                height: `${Math.max(v > 0 ? 6 : 2, (v / max) * 100)}%`,
                                background: color,
                                animationDelay: `${i * 35}ms`
                            }}
                        />
                    </span>
                    <small>{new Date(days[i] + "T00:00:00").getDate()}</small>
                </button>
            ))}
            <span className="adm-bars-total">{fmt(total)} in 14 days</span>
        </div>
    );
};

// Ring gauge (e.g., online % or blocked %)
export const RingGauge = ({ value = 0, total = 0, color = "var(--mongo)", label, size = 92 }) => {
    const r = 38;
    const c = 2 * Math.PI * r;
    const pct = total > 0 ? Math.min(1, value / total) : 0;
    return (
        <div className="adm-ring" style={{ width: size }}>
            <svg viewBox="0 0 96 96" width={size} height={size}>
                <circle cx="48" cy="48" r={r} className="adm-ring-bg" />
                <circle
                    cx="48" cy="48" r={r} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round"
                    strokeDasharray={`${c * pct} ${c}`} transform="rotate(-90 48 48)" className="adm-ring-fg"
                />
                <text x="48" y="53" textAnchor="middle" className="adm-ring-txt">{Math.round(pct * 100)}%</text>
            </svg>
            <span>{label}</span>
        </div>
    );
};
