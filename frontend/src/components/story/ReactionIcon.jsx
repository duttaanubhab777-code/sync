import React from "react";

/* ==========================================================================
   Sync — Story reaction icons (SVG)
   - কিবোর্ডের emoji-র বদলে নিজস্ব SVG আইকন; সব ডিভাইসে একই রকম দেখায়
   - ডাটাবেসে/সার্ভারে আগের মতোই emoji অক্ষর (যেমন "❤️") সেভ হয়; এখানে শুধু দেখানোর রূপ বদলায়
   - SVG-র সাইজ 1em, তাই চারপাশের font-size বদলালেই আইকনও বড়/ছোট হয় (CSS বদলাতে হয় না)
   - স্টাইল: গ্রেডিয়েন্ট + হালকা রিম + গ্লস হাইলাইট + নিচে ছায়া, যাতে ফ্ল্যাট না লেগে "গোল-গাল" দেখায়
   - তালিকায় নেই এমন emoji হলে আগের মতো টেক্সট emoji-ই দেখায়
   ========================================================================== */

const INK = "#4A2E00";
const SKIN = "url(#sync-rx-skin)";
const SKIN2 = "url(#sync-rx-skin2)";
const OUT = "#D98200";

const heartPath =
    "M32 57 C10 41 4 29 4 20 C4 11 11 6 18 6 C25 6 30 10 32 15 C34 10 39 6 46 6 C53 6 60 11 60 20 C60 29 54 41 32 57Z";

const starPoints = (cx, cy, R, r, n, rot = -90) => {
    const pts = [];
    for (let i = 0; i < n * 2; i += 1) {
        const rad = ((rot + (i * 180) / n) * Math.PI) / 180;
        const d = i % 2 === 0 ? R : r;
        pts.push(`${(cx + d * Math.cos(rad)).toFixed(2)},${(cy + d * Math.sin(rad)).toFixed(2)}`);
    }
    return pts.join(" ");
};

const sparkle = (cx, cy, r) =>
    `M${cx} ${cy - r} Q${cx} ${cy} ${cx + r} ${cy} Q${cx} ${cy} ${cx} ${cy + r} Q${cx} ${cy} ${cx - r} ${cy} Q${cx} ${cy} ${cx} ${cy - r}Z`;

// SVG-এর ভেতরে ব্যবহৃত gradient গুলো একবারই পেজে বসে (StoriesPage-এ <ReactionDefs /> একবার রাখা আছে)
export function ReactionDefs() {
    const lin = (id, a, b, x2 = 1, y2 = 1) => (
        <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
            <stop offset="0" stopColor={a} />
            <stop offset="1" stopColor={b} />
        </linearGradient>
    );
    return (
        <svg
            width="0"
            height="0"
            style={{ position: "absolute", pointerEvents: "none" }}
            aria-hidden="true"
            focusable="false"
        >
            <defs>
                <radialGradient id="sync-rx-face" cx="0.36" cy="0.28" r="0.9">
                    <stop offset="0" stopColor="#FFF2A0" />
                    <stop offset="0.5" stopColor="#FFCF3F" />
                    <stop offset="1" stopColor="#F59E0B" />
                </radialGradient>
                <radialGradient id="sync-rx-angry" cx="0.36" cy="0.28" r="0.9">
                    <stop offset="0" stopColor="#FFA68A" />
                    <stop offset="0.55" stopColor="#F4511E" />
                    <stop offset="1" stopColor="#B71C1C" />
                </radialGradient>
                <radialGradient id="sync-rx-shade" cx="0.4" cy="0.35" r="0.75">
                    <stop offset="0.6" stopColor="#8A4B00" stopOpacity="0" />
                    <stop offset="1" stopColor="#8A4B00" stopOpacity="0.3" />
                </radialGradient>
                {lin("sync-rx-skin", "#FFE58F", "#FFB300")}
                {lin("sync-rx-skin2", "#FFCF4A", "#F29100")}
                {lin("sync-rx-sleeve", "#6AA8FF", "#2563EB", 0, 1)}
                {lin("sync-rx-sleeve2", "#8B95A7", "#374151", 0, 1)}
                {lin("sync-rx-h-red", "#FF7A8E", "#DC1239")}
                {lin("sync-rx-h-orange", "#FFBE6B", "#F26200")}
                {lin("sync-rx-h-yellow", "#FFF07A", "#F2B000")}
                {lin("sync-rx-h-green", "#7CEB9B", "#10993F")}
                {lin("sync-rx-h-blue", "#7CC0FF", "#1B5FE0")}
                {lin("sync-rx-h-purple", "#D2A8FF", "#7438E2")}
                {lin("sync-rx-h-black", "#66718A", "#0B1220")}
                {lin("sync-rx-fire", "#FFC21A", "#E8210A", 0.3, 1)}
                {lin("sync-rx-fire-mid", "#FFD84A", "#FF8A00", 0.3, 1)}
                {lin("sync-rx-fire-in", "#FFFBD0", "#FFC400", 0.3, 1)}
                {lin("sync-rx-gold", "#FFF08A", "#F5A000")}
                {lin("sync-rx-gold-d", "#FFD54A", "#C77800")}
                {lin("sync-rx-hat", "#FF86C0", "#D01E7C")}
                {lin("sync-rx-cone", "#FFD060", "#F27000")}
                {lin("sync-rx-rose", "#FF6B7F", "#B0102E")}
                {lin("sync-rx-leaf", "#5FD35F", "#1B8A2F")}
                {lin("sync-rx-choc", "#9A5B34", "#5A2F16", 0, 1)}
                {lin("sync-rx-cream", "#FFD0E6", "#FF8FC0", 0, 1)}
                {lin("sync-rx-ball", "#C084FC", "#7C3AED")}
                {lin("sync-rx-arm", "#FFE08A", "#F5A300")}
            </defs>
        </svg>
    );
}

/* ----------------------------- মুখ ও চোখের অংশ ----------------------------- */
const Face = ({ fill = "url(#sync-rx-face)", rim = "#E08E00", children }) => (
    <>
        <circle cx="32" cy="32" r="29" fill={fill} />
        <circle cx="32" cy="32" r="29" fill="url(#sync-rx-shade)" />
        <circle cx="32" cy="32" r="28.3" fill="none" stroke={rim} strokeWidth="1.4" opacity="0.85" />
        <ellipse cx="22" cy="13.5" rx="11" ry="4.8" fill="#fff" opacity="0.32" transform="rotate(-20 22 13.5)" />
        {children}
    </>
);

const stroke = (w = 3.2) => ({
    fill: "none",
    stroke: INK,
    strokeWidth: w,
    strokeLinecap: "round",
    strokeLinejoin: "round"
});

const DotEyes = ({ y = 27, r = 3.6, dx = 11 }) => (
    <>
        <ellipse cx={32 - dx} cy={y} rx={r} ry={r * 1.3} fill={INK} />
        <ellipse cx={32 + dx} cy={y} rx={r} ry={r * 1.3} fill={INK} />
        <circle cx={32 - dx + 1.3} cy={y - 1.9} r={r * 0.4} fill="#fff" />
        <circle cx={32 + dx + 1.3} cy={y - 1.9} r={r * 0.4} fill="#fff" />
    </>
);

const Cheeks = ({ y = 38, o = 0.5 }) => (
    <>
        <ellipse cx="12.5" cy={y} rx="4.8" ry="3" fill="#FF6F8E" opacity={o} />
        <ellipse cx="51.5" cy={y} rx="4.8" ry="3" fill="#FF6F8E" opacity={o} />
    </>
);

const BigGrin = ({ y = 36, teeth = true }) => (
    <>
        <path d={`M15 ${y} Q32 ${y + 28} 49 ${y} Z`} fill="#5B1A0B" stroke="#5B1A0B" strokeWidth="2" strokeLinejoin="round" />
        {teeth && (
            <path
                d={`M18.5 ${y + 1.2} Q32 ${y + 5} 45.5 ${y + 1.2} L44 ${y + 5.5} Q32 ${y + 9} 20 ${y + 5.5} Z`}
                fill="#fff"
            />
        )}
        <path d={`M24 ${y + 13.2} Q32 ${y + 8} 40 ${y + 13.2} Q32 ${y + 18.5} 24 ${y + 13.2}Z`} fill="#FF7A7A" />
    </>
);

const MiniHeart = ({ x, y, s = 1, fill = "#FF2D55" }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
        <path
            d="M0 3.5 C-1.5 0.5 -6.5 0 -6.5 -3.5 C-6.5 -6.5 -2 -8 0 -4.5 C2 -8 6.5 -6.5 6.5 -3.5 C6.5 0 1.5 0.5 0 3.5Z"
            fill={fill}
        />
        <path d="M-4.4 -5 Q-3 -6 -1.8 -5.2" stroke="#fff" strokeWidth="1" strokeLinecap="round" fill="none" opacity="0.7" />
    </g>
);

const Tear = ({ d }) => (
    <>
        <path d={d} fill="#5CC8FF" />
        <path d={d} fill="none" stroke="#2AA3E0" strokeWidth="0.8" />
    </>
);

const FACES = {
    "😀": (
        <Face>
            <DotEyes />
            <BigGrin />
        </Face>
    ),
    "😁": (
        <Face>
            <path d="M14 28 Q20.5 20 27 28" {...stroke(3.6)} />
            <path d="M37 28 Q43.5 20 50 28" {...stroke(3.6)} />
            <path d="M13 37 Q32 62 51 37 Z" fill="#5B1A0B" stroke="#5B1A0B" strokeWidth="2" strokeLinejoin="round" />
            <path d="M16.5 38.2 Q32 44 47.5 38.2 L46 43.5 Q32 48.5 18 43.5 Z" fill="#fff" />
            <path d="M24 53 Q32 47.5 40 53 Q32 58 24 53Z" fill="#FF7A7A" />
            <Cheeks y={36} o={0.4} />
        </Face>
    ),
    "😂": (
        <Face>
            <path d="M14 21 L27 26.5 L14 32" {...stroke(3.4)} />
            <path d="M50 21 L37 26.5 L50 32" {...stroke(3.4)} />
            <BigGrin y={37} />
            <Tear d="M9 30 Q2 36 5 43 Q11 44 13 38 Z" />
            <Tear d="M55 30 Q62 36 59 43 Q53 44 51 38 Z" />
        </Face>
    ),
    "🤣": (
        <g transform="rotate(-24 32 32)">
            <Face>
                <path d="M14 21 L27 26.5 L14 32" {...stroke(3.4)} />
                <path d="M50 21 L37 26.5 L50 32" {...stroke(3.4)} />
                <BigGrin y={37} />
                <Tear d="M9 30 Q2 36 5 43 Q11 44 13 38 Z" />
                <Tear d="M55 30 Q62 36 59 43 Q53 44 51 38 Z" />
            </Face>
        </g>
    ),
    "😊": (
        <Face>
            <path d="M15 28 Q21 20 27 28" {...stroke(3.4)} />
            <path d="M37 28 Q43 20 49 28" {...stroke(3.4)} />
            <path d="M21 39 Q32 50 43 39" {...stroke(3.4)} />
            <Cheeks />
        </Face>
    ),
    "😍": (
        <Face>
            <MiniHeart x={21} y={27} s={1.6} />
            <MiniHeart x={43} y={27} s={1.6} />
            <BigGrin y={37} />
        </Face>
    ),
    "🥰": (
        <>
            <Face>
                <path d="M15 29 Q21 21 27 29" {...stroke(3.4)} />
                <path d="M37 29 Q43 21 49 29" {...stroke(3.4)} />
                <path d="M21 40 Q32 51 43 40" {...stroke(3.4)} />
                <Cheeks y={39} o={0.6} />
            </Face>
            <MiniHeart x={7} y={14} s={1.1} />
            <MiniHeart x={57} y={12} s={0.95} fill="#FF5C8A" />
            <MiniHeart x={49} y={2} s={0.65} fill="#FF2D55" />
        </>
    ),
    "😘": (
        <>
            <Face>
                <ellipse cx="42" cy="27" rx="3.6" ry="4.7" fill={INK} />
                <circle cx="43.3" cy="25.2" r="1.5" fill="#fff" />
                <path d="M15 28 Q21 21 27 28" {...stroke(3.4)} />
                <path d="M29 40 Q24 44 29 48 Q35 46 35 43 Q35 40 29 40Z" fill="#D63A3A" />
                <Cheeks y={38} o={0.5} />
            </Face>
            <MiniHeart x={49} y={46} s={1.25} />
        </>
    ),
    "😎": (
        <Face>
            <path d="M8 22 H29 V30 Q29 38 21 38 H16 Q8 38 8 30Z" fill="#111827" />
            <path d="M35 22 H56 V30 Q56 38 48 38 H43 Q35 38 35 30Z" fill="#111827" />
            <path d="M29 25 H35" {...stroke(3)} stroke="#111827" />
            <path d="M11.5 25.5 L19 25.5 M12 29 L15 29" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity="0.5" />
            <path d="M38.5 25.5 L46 25.5 M39 29 L42 29" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity="0.5" />
            <path d="M20 45 Q32 55 44 45" {...stroke(3.4)} />
        </Face>
    ),
    "🤩": (
        <Face>
            <polygon points={starPoints(21, 27, 10.8, 4.7, 5)} fill="#FFD43B" stroke="#E8590C" strokeWidth="1.6" strokeLinejoin="round" />
            <polygon points={starPoints(43, 27, 10.8, 4.7, 5)} fill="#FFD43B" stroke="#E8590C" strokeWidth="1.6" strokeLinejoin="round" />
            <BigGrin y={38} />
        </Face>
    ),
    "🥳": (
        <>
            <Face>
                <DotEyes y={32} />
                <path d="M19 41 Q32 56 45 41 Z" fill="#5B1A0B" stroke="#5B1A0B" strokeWidth="2" strokeLinejoin="round" />
                <path d="M26 48 Q32 44.5 38 48 Q32 53 26 48Z" fill="#FF7A7A" />
                <Cheeks y={41} o={0.45} />
            </Face>
            <path d="M17 22 L32 -2 L47 22 Q32 28 17 22Z" fill="url(#sync-rx-hat)" />
            <path d="M22.5 15.5 Q32 20 41.5 15.5" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.8" />
            <path d="M27 8 L31 10 M35 5 L38 8" stroke="#FFE066" strokeWidth="2" strokeLinecap="round" />
            <circle cx="32" cy="0.5" r="4.6" fill="#FFE066" stroke="#F5B800" strokeWidth="1" />
            <circle cx="55" cy="14" r="2.2" fill="#3B82F6" />
            <circle cx="9" cy="10" r="2" fill="#22C55E" />
            <rect x="52" y="30" width="5.5" height="2.8" rx="1.2" fill="#FF4D6D" transform="rotate(35 54 31)" />
        </>
    ),
    "😜": (
        <Face>
            <path d="M14 28 Q20.5 21 27 28" {...stroke(3.4)} />
            <ellipse cx="43" cy="27.5" rx="4" ry="5" fill={INK} />
            <circle cx="44.4" cy="25.3" r="1.6" fill="#fff" />
            <path d="M17 38 Q32 52 47 38" {...stroke(3.4)} />
            <path d="M26 44 L26 52 Q26 58 32 58 Q38 58 38 52 L38 44Z" fill="#FF6F8E" stroke="#E0446A" strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M32 47 V54" stroke="#E0446A" strokeWidth="1.6" strokeLinecap="round" />
            <Cheeks y={38} o={0.4} />
        </Face>
    ),
    "🤔": (
        <>
            <Face>
                <path d="M13 21 L27 21" {...stroke(2.8)} />
                <path d="M37 16 Q44 11 51 17" {...stroke(2.8)} />
                <DotEyes y={29} />
                <path d="M21 46 Q27 42 32 45 T40 44" {...stroke(3.2)} />
            </Face>
            <rect x="33" y="43" width="11" height="17" rx="5.5" transform="rotate(-18 38 51)" fill={SKIN} stroke={OUT} strokeWidth="1.6" />
        </>
    ),
    "😮": (
        <Face>
            <path d="M14 17 Q20 12.5 27 16.5" {...stroke(2.8)} />
            <path d="M50 17 Q44 12.5 37 16.5" {...stroke(2.8)} />
            <DotEyes y={27} r={3.9} />
            <ellipse cx="32" cy="45" rx="6" ry="8" fill="#5B1A0B" />
            <ellipse cx="32" cy="49.5" rx="3.6" ry="2.6" fill="#FF7A7A" />
        </Face>
    ),
    "😲": (
        <Face>
            <path d="M12 14 Q20 8 28 13" {...stroke(2.8)} />
            <path d="M52 14 Q44 8 36 13" {...stroke(2.8)} />
            <circle cx="21" cy="26" r="8.2" fill="#fff" stroke="#E7C26A" strokeWidth="1.2" />
            <circle cx="43" cy="26" r="8.2" fill="#fff" stroke="#E7C26A" strokeWidth="1.2" />
            <circle cx="21" cy="26.5" r="3.8" fill={INK} />
            <circle cx="43" cy="26.5" r="3.8" fill={INK} />
            <circle cx="22.2" cy="25" r="1.3" fill="#fff" />
            <circle cx="44.2" cy="25" r="1.3" fill="#fff" />
            <ellipse cx="32" cy="46" rx="7.5" ry="9" fill="#5B1A0B" />
            <ellipse cx="32" cy="51.5" rx="4.4" ry="3" fill="#FF7A7A" />
            <Cheeks y={37} o={0.35} />
        </Face>
    ),
    "🥺": (
        <Face>
            <path d="M14 20 L26 16" {...stroke(2.6)} />
            <path d="M50 20 L38 16" {...stroke(2.6)} />
            <circle cx="21" cy="29" r="7.8" fill={INK} />
            <circle cx="43" cy="29" r="7.8" fill={INK} />
            <circle cx="18.4" cy="26" r="3" fill="#fff" />
            <circle cx="40.4" cy="26" r="3" fill="#fff" />
            <circle cx="23.6" cy="32.2" r="1.5" fill="#fff" />
            <circle cx="45.6" cy="32.2" r="1.5" fill="#fff" />
            <path d="M26.5 46.5 Q32 42 37.5 46.5" {...stroke(3)} />
            <Cheeks y={40} o={0.4} />
        </Face>
    ),
    "😢": (
        <Face>
            <path d="M14 22 L27 17.5" {...stroke(2.8)} />
            <path d="M50 22 L37 17.5" {...stroke(2.8)} />
            <DotEyes y={28} />
            <path d="M22 47 Q32 38.5 42 47" {...stroke(3.4)} />
            <Tear d="M18.5 34 Q13 42 18.5 46 Q24 42 18.5 34Z" />
        </Face>
    ),
    "😭": (
        <Face>
            <path d="M14 27 Q20.5 33 27 27" {...stroke(3.4)} />
            <path d="M37 27 Q43.5 33 50 27" {...stroke(3.4)} />
            <Tear d="M19 31 Q10 40 14 52 Q22 50 22 38Z" />
            <Tear d="M45 31 Q54 40 50 52 Q42 50 42 38Z" />
            <path d="M21 50 Q32 37 43 50 Q32 54 21 50Z" fill="#5B1A0B" />
        </Face>
    ),
    "😡": (
        <Face fill="url(#sync-rx-angry)" rim="#9B1C1C">
            <path d="M13 19 L28 26" {...stroke(3.6)} stroke="#4A0E0E" />
            <path d="M51 19 L36 26" {...stroke(3.6)} stroke="#4A0E0E" />
            <ellipse cx="21" cy="31" rx="3.4" ry="4.2" fill="#4A0E0E" />
            <ellipse cx="43" cy="31" rx="3.4" ry="4.2" fill="#4A0E0E" />
            <path d="M21 49 Q32 39 43 49" {...stroke(3.6)} stroke="#4A0E0E" />
        </Face>
    ),
    "🤯": (
        <>
            <polygon points={starPoints(32, 15, 29, 15, 9, -90)} fill="#FF8A00" stroke="#E8590C" strokeWidth="1.4" strokeLinejoin="round" />
            <polygon points={starPoints(32, 15, 19, 9, 9, -90)} fill="#FFE259" />
            <g transform="translate(32 40) scale(0.82) translate(-32 -32)">
                <Face>
                    <circle cx="21" cy="26" r="8" fill="#fff" stroke="#E7C26A" strokeWidth="1.2" />
                    <circle cx="43" cy="26" r="8" fill="#fff" stroke="#E7C26A" strokeWidth="1.2" />
                    <circle cx="21" cy="26" r="3.2" fill={INK} />
                    <circle cx="43" cy="26" r="3.2" fill={INK} />
                    <ellipse cx="32" cy="46" rx="7" ry="8.5" fill="#5B1A0B" />
                    <ellipse cx="32" cy="51" rx="4" ry="2.8" fill="#FF7A7A" />
                </Face>
            </g>
        </>
    )
};

/* --------------------------------- হাত --------------------------------- */
const hand = { fill: SKIN, stroke: OUT, strokeWidth: 1.8, strokeLinejoin: "round" };
const crease = { stroke: OUT, strokeWidth: 1.7, strokeLinecap: "round", opacity: 0.6, fill: "none" };

const Thumb = ({ flip }) => (
    <g transform={flip ? "translate(0 64) scale(1 -1)" : undefined}>
        <rect x="5" y="28" width="13" height="29" rx="3.5" fill="url(#sync-rx-sleeve)" />
        <path
            d="M20 29 L31 13 Q35 6 41 9 Q46 12 43 19 L40 26 H53 Q59 26 59 32 Q59 35 57 37 Q59 39 59 42 Q59 45 56.5 47 Q58 49 58 51.5 Q58 56 52 56 H26 Q20 56 20 50Z"
            {...hand}
        />
        <path d="M32 37 H53 M32 46 H52" {...crease} />
        <path d="M30 19 Q34 12 38 13" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.5" />
    </g>
);

const HANDS = {
    "👍": <Thumb />,
    "👎": <Thumb flip />,
    "👏": (
        <>
            <g transform="rotate(-24 32 60)">
                <rect x="9" y="12" width="25" height="46" rx="12.5" fill={SKIN2} stroke={OUT} strokeWidth="1.8" />
                <path d="M16 22 V30 M22 19 V28 M28 20 V29" {...crease} />
            </g>
            <g transform="rotate(24 32 60)">
                <rect x="30" y="12" width="25" height="46" rx="12.5" {...hand} />
                <path d="M36 20 V29 M42 19 V28 M48 22 V30" {...crease} />
                <path d="M38 17 Q43 13 49 17" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.5" />
            </g>
            <path d="M32 2 V8 M17 4 L20 9 M47 4 L44 9 M6 14 L11 16 M58 14 L53 16" stroke="#FFB300" strokeWidth="3" strokeLinecap="round" />
        </>
    ),
    "🙌": (
        <>
            <g transform="rotate(-12 17 52)">
                <rect x="5" y="14" width="24" height="42" rx="11" fill={SKIN2} stroke={OUT} strokeWidth="1.8" />
                <path d="M12 12 V24 M17 10 V22 M22 12 V24" {...crease} />
                <rect x="21" y="26" width="9" height="20" rx="4.5" fill={SKIN2} stroke={OUT} strokeWidth="1.6" />
            </g>
            <g transform="rotate(12 47 52)">
                <rect x="35" y="14" width="24" height="42" rx="11" {...hand} />
                <path d="M42 12 V24 M47 10 V22 M52 12 V24" {...crease} />
                <rect x="34" y="26" width="9" height="20" rx="4.5" {...hand} />
            </g>
            <path d="M32 3 V9 M24 6 L26 11 M40 6 L38 11" stroke="#FFB300" strokeWidth="3" strokeLinecap="round" />
        </>
    ),
    "🙏": (
        <>
            <path d="M32 4 Q26 4 24 12 L14 40 Q11 52 21 56 L32 57Z" fill={SKIN2} stroke={OUT} strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M32 4 Q38 4 40 12 L50 40 Q53 52 43 56 L32 57Z" {...hand} />
            <path d="M32 6 V56" stroke={OUT} strokeWidth="1.8" strokeLinecap="round" />
            <path d="M32 15 L27 19 M32 23 L25 28 M32 31 L24 37" {...crease} />
            <path d="M32 15 L37 19 M32 23 L39 28 M32 31 L40 37" {...crease} />
            <rect x="15" y="52" width="34" height="10" rx="3.5" fill="url(#sync-rx-sleeve)" />
        </>
    ),
    "💪": (
        <>
            {/* বাইরের রেখা আগে, তারপর একই আকার ভরাট: জোড়ার জায়গায় ভেতরে দাগ পড়ে না */}
            <g fill={OUT} stroke={OUT} strokeWidth="3.6" strokeLinejoin="round">
                <rect x="8" y="38" width="52" height="19" rx="9.500" />
                <rect x="6" y="14" width="19" height="43" rx="9.500" />
                <rect x="2" y="2" width="27" height="21" rx="10" />
                <ellipse cx="41" cy="36" rx="14" ry="10" />
            </g>
            <g fill={SKIN}>
                <rect x="8" y="38" width="52" height="19" rx="9.500" />
                <rect x="6" y="14" width="19" height="43" rx="9.500" />
                <rect x="2" y="2" width="27" height="21" rx="10" />
                <ellipse cx="41" cy="36" rx="14" ry="10" />
            </g>
            <path d="M9 9 V16 M15.500 7.500 V15.500 M22 9 V16" {...crease} />
            <path d="M31 33 Q41 27 50 34" stroke={OUT} strokeWidth="1.800" strokeLinecap="round" fill="none" opacity="0.5" />
            <path d="M33 30 Q39 26 46 28" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" fill="none" opacity="0.6" />
            <path d="M10 28 V46" stroke="#fff" strokeWidth="2.400" strokeLinecap="round" fill="none" opacity="0.45" />
        </>
    ),
    "👌": (
        <>
            <path d="M16 50 Q14 38 24 34 L40 32 Q52 32 52 44 Q52 56 40 58 H28 Q18 58 16 50Z" {...hand} />
            <g transform="rotate(-6 38 36)">
                <rect x="31" y="4" width="10.5" height="36" rx="5.2" {...hand} />
            </g>
            <g transform="rotate(8 46 38)">
                <rect x="41" y="10" width="10" height="32" rx="5" {...hand} />
            </g>
            <g transform="rotate(20 52 40)">
                <rect x="49" y="20" width="9" height="24" rx="4.5" {...hand} />
            </g>
            <circle cx="20" cy="33" r="11" fill="none" stroke={OUT} strokeWidth="9.4" />
            <circle cx="20" cy="33" r="11" fill="none" stroke={SKIN} strokeWidth="6.4" />
            <path d="M12 26 Q16 22 21 22" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.55" />
        </>
    ),
    "✌": (
        <>
            <g transform="rotate(-13 26 38)">
                <rect x="19" y="3" width="11.5" height="38" rx="5.7" {...hand} />
            </g>
            <g transform="rotate(13 38 38)">
                <rect x="33.5" y="3" width="11.5" height="38" rx="5.7" {...hand} />
            </g>
            <path d="M16 40 Q14 33 22 32 H44 Q52 32 52 41 V50 Q52 59 43 59 H26 Q16 59 16 50Z" {...hand} />
            <rect x="40" y="38" width="10" height="13" rx="5" fill={SKIN2} stroke={OUT} strokeWidth="1.6" />
            <path d="M12 46 Q8 40 13 36 Q19 36 22 44 L24 52 Q16 54 12 46Z" fill={SKIN2} stroke={OUT} strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M24 12 L26 24 M42 12 L40 24" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity="0.5" />
        </>
    ),
    "🤞": (
        <>
            <g transform="rotate(17 27 44)">
                <rect x="21" y="4" width="11.500" height="42" rx="5.700" fill={SKIN2} stroke={OUT} strokeWidth="1.800" />
            </g>
            <g transform="rotate(-17 38 44)">
                <rect x="32.500" y="4" width="11.500" height="42" rx="5.700" {...hand} />
            </g>
            <path d="M17 44 Q15 37 23 36 H47 Q55 37 54 46 V50 Q54 59 45 59 H27 Q17 59 17 50Z" {...hand} />
            <rect x="43" y="40" width="9" height="13" rx="4.500" fill={SKIN2} stroke={OUT} strokeWidth="1.600" />
            <path d="M12 49 Q8 42 14 39 Q20 40 22 47 L24 54 Q16 56 12 49Z" fill={SKIN2} stroke={OUT} strokeWidth="1.600" strokeLinejoin="round" />
            <path d="M30 26 Q33 22 36 20" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" fill="none" opacity="0.5" />
        </>
    ),
    "🤝": (
        <>
            <rect x="0" y="22" width="14" height="26" rx="3.5" fill="url(#sync-rx-sleeve)" />
            <rect x="50" y="22" width="14" height="26" rx="3.5" fill="url(#sync-rx-sleeve2)" />
            <path d="M14 26 L27 21 Q32 19.500 37 22 L50 27 V44 L38 53 Q32 56 26 53 L14 45Z" {...hand} />
            <path d="M20 29 Q28 24 36 29 Q42 33 40 38" stroke={OUT} strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.55" />
            <circle cx="24" cy="46" r="4" fill={SKIN2} stroke={OUT} strokeWidth="1.5" />
            <circle cx="32" cy="49.500" r="4" fill={SKIN2} stroke={OUT} strokeWidth="1.5" />
            <circle cx="40" cy="47" r="4" fill={SKIN2} stroke={OUT} strokeWidth="1.5" />
            <path d="M22 28 Q27 24 33 25" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.5" />
        </>
    ),
    "👀": (
        <>
            <ellipse cx="19" cy="32" rx="13" ry="17" fill="#fff" stroke="#B8C4CE" strokeWidth="2" />
            <ellipse cx="45" cy="32" rx="13" ry="17" fill="#fff" stroke="#B8C4CE" strokeWidth="2" />
            <ellipse cx="23" cy="35" rx="6.4" ry="8.4" fill="#3B2A1A" />
            <ellipse cx="49" cy="35" rx="6.4" ry="8.4" fill="#3B2A1A" />
            <circle cx="23" cy="35" r="3.2" fill="#0B0B0B" />
            <circle cx="49" cy="35" r="3.2" fill="#0B0B0B" />
            <circle cx="21" cy="31" r="2.4" fill="#fff" />
            <circle cx="47" cy="31" r="2.4" fill="#fff" />
        </>
    ),
    "🫶": (
        <>
            <path
                d="M32 58 C12 46 3 35 4 23 C5 13 16 9 24 15 Q30 19 32 25 Q34 19 40 15 C48 9 59 13 60 23 C61 35 52 46 32 58Z"
                {...hand}
            />
            <path d="M32 25 Q28 30 31 36" stroke={OUT} strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.5" />
            <path d="M10 22 Q12 16 18 16 M14 30 Q15 24 21 22 M20 38 Q22 30 27 29" {...crease} />
            <path d="M54 22 Q52 16 46 16 M50 30 Q49 24 43 22 M44 38 Q42 30 37 29" {...crease} />
            <MiniHeart x={32} y={34} s={1.9} />
            <path d="M12 20 Q16 15 22 16" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.5" />
        </>
    )
};

/* ------------------------------ হৃদয় ও ভাইব ------------------------------ */
const Heart = ({ grad, crack }) => (
    <>
        <path d={heartPath} fill={`url(#sync-rx-h-${grad})`} />
        <path d={heartPath} fill="none" stroke="#000" strokeOpacity="0.14" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M12.5 17 Q15.500 10.500 22.500 11" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" fill="none" opacity="0.55" />
        <circle cx="12" cy="23" r="1.9" fill="#fff" opacity="0.55" />
        {crack && (
            <path d="M33 13 L26 25 L37 31 L28 42 L34 56" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.92" />
        )}
    </>
);

const confetti = [
    ["rect", 10, 12, "#FF4D6D", 30],
    ["rect", 52, 10, "#3B82F6", -20],
    ["circle", 56, 32, "#22C55E"],
    ["circle", 8, 34, "#FACC15"],
    ["rect", 46, 4, "#A855F7", 50],
    ["circle", 22, 5, "#06B6D4"],
    ["rect", 58, 52, "#FF8A00", -35],
    ["rect", 4, 54, "#EC4899", 25]
];

const VIBES = {
    "❤": <Heart grad="red" />,
    "🧡": <Heart grad="orange" />,
    "💛": <Heart grad="yellow" />,
    "💚": <Heart grad="green" />,
    "💙": <Heart grad="blue" />,
    "💜": <Heart grad="purple" />,
    "🖤": <Heart grad="black" />,
    "💔": <Heart grad="red" crack />,
    "🔥": (
        <>
            <path d="M32 2 C34 14 48 20 48 37 C48 50 41 60 32 60 C22 60 15 52 15 41 C15 33 19 29 23 22 C24 28.5 27.500 31 29 29 C31 20 28 11 32 2Z" fill="url(#sync-rx-fire)" />
            <path d="M33 22 C37 30 42 35 42 44 C42 52 37.500 58 32 58 C26 58 22 53 22 47 C22 41 27 38 29 30 C31 33 32 30 33 22Z" fill="url(#sync-rx-fire-mid)" />
            <path d="M32 36 C35.500 41 38 44 38 49 C38 54 35 57 32 57 C29 57 26 54 26 50 C26 45 30 43 32 36Z" fill="url(#sync-rx-fire-in)" />
            <path d="M22 28 Q19 34 20 40" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.4" />
        </>
    ),
    "✨": (
        <>
            <path d={sparkle(27, 36, 23)} fill="url(#sync-rx-gold)" stroke="#F59F00" strokeWidth="1" strokeLinejoin="round" />
            <path d={sparkle(51, 13, 11)} fill="url(#sync-rx-gold)" stroke="#F59F00" strokeWidth="1" strokeLinejoin="round" />
            <path d={sparkle(52, 52, 8.5)} fill="url(#sync-rx-gold)" stroke="#F59F00" strokeWidth="1" strokeLinejoin="round" />
            <circle cx="27" cy="36" r="3.4" fill="#fff" opacity="0.85" />
        </>
    ),
    "🎉": (
        <>
            <path d="M5 59 L17 22 L42 47 Z" fill="url(#sync-rx-cone)" stroke="#D96800" strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M12 41 L24 31 M8 52 L33 36" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
            <path d="M9 50 L13 40 M16 55 L24 42" stroke="#FF4D6D" strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
            <ellipse cx="29.5" cy="34.500" rx="6" ry="13" transform="rotate(-45 29.500 34.500)" fill="#D96800" />
            <circle cx="46" cy="14" r="3.2" fill="#FF4D6D" />
            <circle cx="56" cy="30" r="3" fill="#3B82F6" />
            <circle cx="32" cy="10" r="2.6" fill="#22C55E" />
            <rect x="44" y="30" width="7" height="3.6" rx="1.4" fill="#FACC15" transform="rotate(30 47 32)" />
            <rect x="22" y="14" width="7" height="3.6" rx="1.4" fill="#A855F7" transform="rotate(-25 25 16)" />
            <path d="M40 22 Q46 24 44 30 M52 16 Q58 20 55 25" stroke="#FF4D6D" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </>
    ),
    "🎊": (
        <>
            <circle cx="32" cy="36" r="19" fill="url(#sync-rx-ball)" />
            <path d="M14 30 Q32 40 50 30 M14 42 Q32 52 50 42" stroke="#fff" strokeWidth="2" fill="none" opacity="0.35" />
            <circle cx="24" cy="28" r="2.6" fill="#FACC15" />
            <circle cx="38" cy="32" r="2.6" fill="#FF4D6D" />
            <circle cx="28" cy="42" r="2.6" fill="#22D3EE" />
            <circle cx="40" cy="46" r="2.4" fill="#4ADE80" />
            <path d="M22 24 Q26 18 33 19" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" fill="none" opacity="0.5" />
            <path d="M32 17 V10 M32 10 L28 6 M32 10 L36 6" stroke="#F5A000" strokeWidth="2.6" strokeLinecap="round" fill="none" />
            {confetti.map(([kind, x, y, color, rot], i) =>
                kind === "rect" ? (
                    <rect key={i} x={x} y={y} width="6.5" height="3.2" rx="1.2" fill={color} transform={`rotate(${rot} ${x + 3} ${y + 1.6})`} />
                ) : (
                    <circle key={i} cx={x} cy={y} r="2.5" fill={color} />
                )
            )}
        </>
    ),
    "⭐": (
        <>
            <polygon points={starPoints(32, 34, 28, 12.4, 5)} fill="url(#sync-rx-gold)" stroke="#F59F00" strokeWidth="3" strokeLinejoin="round" />
            <polygon points={starPoints(32, 34, 15, 6.5, 5)} fill="#fff" opacity="0.35" />
            <path d="M30.500 13 L28.500 21" stroke="#fff" strokeWidth="2.800" strokeLinecap="round" fill="none" opacity="0.65" />
        </>
    ),
    "💯": (
        <>
            <g fill="none" stroke="#9E1015" strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round" transform="translate(0 2.200)">
                <path d="M8 24 L14.500 19 V44" />
                <rect x="21" y="19" width="14" height="25" rx="7" />
                <rect x="41" y="19" width="14" height="25" rx="7" />
                <path d="M10 53 H54" />
                <path d="M15 59 H49" />
            </g>
            <g fill="none" stroke="#F0262C" strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 24 L14.500 19 V44" />
                <rect x="21" y="19" width="14" height="25" rx="7" />
                <rect x="41" y="19" width="14" height="25" rx="7" />
                <path d="M10 53 H54" />
                <path d="M15 59 H49" />
            </g>
            <path d="M24 28 V33 M44 28 V33" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity="0.45" />
        </>
    ),
    "🏆": (
        <>
            <path d="M18 10 H8 Q7 27 21 31 M46 10 H56 Q57 27 43 31" fill="none" stroke="#E69500" strokeWidth="4.600" strokeLinecap="round" />
            <path d="M16 6 H48 V26 Q48 41 32 43 Q16 41 16 26Z" fill="url(#sync-rx-gold)" stroke="#E69500" strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M21 10 V26 Q21 34 27 37" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.55" />
            <polygon points={starPoints(34, 22, 7.6, 3.2, 5)} fill="#fff" opacity="0.9" />
            <rect x="27.500" y="42" width="9" height="9" fill="url(#sync-rx-gold-d)" />
            <rect x="19" y="50" width="26" height="9" rx="3" fill="url(#sync-rx-gold-d)" stroke="#B7791F" strokeWidth="1" />
        </>
    ),
    "💥": (
        <>
            <polygon points={starPoints(32, 32, 30, 16, 10, -80)} fill="#FF8A00" stroke="#E8590C" strokeWidth="1.6" strokeLinejoin="round" />
            <polygon points={starPoints(32, 32, 20, 10.500, 10, -80)} fill="#FFC42E" />
            <polygon points={starPoints(32, 32, 11, 6, 10, -80)} fill="#FFF6B0" />
        </>
    ),
    "🌹": (
        <>
            <path d="M32 40 Q30 52 33 62" stroke="#1B8A2F" strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M31 52 Q20 50 16 42 Q27 42 31 52Z" fill="url(#sync-rx-leaf)" stroke="#167026" strokeWidth="1" strokeLinejoin="round" />
            <path d="M33 56 Q44 54 48 46 Q37 46 33 56Z" fill="url(#sync-rx-leaf)" stroke="#167026" strokeWidth="1" strokeLinejoin="round" />
            <path d="M13 22 Q12 6 32 5 Q52 6 51 22 Q50 38 32 43 Q14 38 13 22Z" fill="url(#sync-rx-rose)" />
            <path d="M22 16 Q32 8 42 16 Q46 26 36 31 Q24 32 22 16Z" fill="#E0233F" stroke="#8F0C26" strokeWidth="1.3" />
            <path d="M28 18 Q34 14 38 19 Q38 25 31 25 Q26 24 28 18Z" fill="#B8112E" stroke="#8F0C26" strokeWidth="1.2" />
            <path d="M18 14 Q16 28 30 38 M46 14 Q48 28 34 38" stroke="#8F0C26" strokeWidth="1.5" fill="none" strokeLinecap="round" opacity="0.7" />
            <path d="M18 12 Q24 7 31 7" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.5" />
        </>
    ),
    "🎂": (
        <>
            <ellipse cx="32" cy="58" rx="28" ry="4.500" fill="#CBD5E1" />
            <rect x="7" y="38" width="50" height="19" rx="5" fill="url(#sync-rx-choc)" />
            <rect x="12" y="26" width="40" height="16" rx="5" fill="url(#sync-rx-cream)" />
            <path d="M7 40 Q7 36 12 36 H52 Q57 36 57 40 Q57 46 52 46 Q50 52 46 46 Q43 49 40 46 Q36 53 32 46 Q28 50 24 46 Q20 52 17 46 Q10 47 7 40Z" fill="#FFF1F7" />
            <path d="M14 30 Q20 28 26 30" stroke="#fff" strokeWidth="2.400" strokeLinecap="round" fill="none" opacity="0.7" />
            <rect x="22" y="13" width="4.500" height="14" rx="1.600" fill="#38BDF8" />
            <rect x="30" y="11" width="4.500" height="16" rx="1.600" fill="#FACC15" />
            <rect x="38" y="13" width="4.500" height="14" rx="1.600" fill="#4ADE80" />
            <path d="M24.200 3 Q27.500 8 24.200 12 Q21 8 24.200 3Z" fill="#FF8A00" />
            <path d="M32.200 1 Q35.500 6 32.200 10 Q29 6 32.200 1Z" fill="#FF8A00" />
            <path d="M40.200 3 Q43.500 8 40.200 12 Q37 8 40.200 3Z" fill="#FF8A00" />
            <circle cx="14" cy="48" r="1.800" fill="#FFD7A8" />
            <circle cx="50" cy="49" r="1.800" fill="#FFD7A8" />
        </>
    )
};

const ICONS = { ...FACES, ...HANDS, ...VIBES };

// ক্রম = পিকারে দেখানোর ক্রম (StoriesPage এই গ্রুপগুলো ব্যবহার করে); আগের সব emoji-ই আছে
export const REACTION_ICON_GROUPS = [
    {
        label: "Faces",
        items: [
            "😀", "😁", "😂", "🤣", "😊", "😍", "🥰", "😘", "😎", "🤩",
            "🥳", "😜", "🤔", "😮", "😲", "🥺", "😢", "😭", "😡", "🤯"
        ]
    },
    {
        label: "Hands",
        items: ["👍", "👎", "👏", "🙌", "🙏", "💪", "👌", "✌️", "🤝", "🤞", "👀", "🫶"]
    },
    {
        label: "Love & vibes",
        items: [
            "❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "💔", "💯", "🔥",
            "✨", "🎉", "🎊", "⭐", "💥", "🌹", "🎂", "🏆"
        ]
    }
];

// "❤️" আর "❤" একই ধরা হয় (variation selector বাদ দিয়ে মেলানো)
const norm = e => String(e || "").replace(/\uFE0F/g, "");

export const hasReactionIcon = emoji => Boolean(ICONS[norm(emoji)]);

export default function ReactionIcon({ emoji, className = "", title }) {
    const icon = ICONS[norm(emoji)];
    if (!icon) {
        // তালিকার বাইরের (পুরোনো) emoji: আগের মতো টেক্সট
        return <span className={className}>{emoji}</span>;
    }
    return (
        <svg
            className={`sync-rx ${className}`.trim()}
            viewBox="0 0 64 64"
            width="1em"
            height="1em"
            role="img"
            aria-label={title || emoji}
            style={{ display: "block", overflow: "visible" }}
        >
            {icon}
        </svg>
    );
}
