/**
 * Evening-theme centrepiece for the restaurant intro: a glowing champagne ring holding a lit
 * candle whose flame flickers and whose warm light breathes over the room photo behind it.
 * Decorative only; all motion is CSS (.candle-*) and stops for reduced motion.
 */
export function CandleRing({ className }: { className?: string }) {
  return (
    <div aria-hidden className={className}>
      <div className="candle-ring relative aspect-square w-full rounded-full">
        {/* warm light filling the ring and spilling past it */}
        <div className="candle-glow absolute -inset-[18%] rounded-full bg-[radial-gradient(circle_at_50%_58%,rgba(255,196,120,0.42)_0%,rgba(226,150,80,0.2)_32%,rgba(183,110,60,0.06)_55%,transparent_70%)]" />
        <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_50%_60%,rgba(255,214,150,0.16)_0%,rgba(40,22,14,0.55)_70%)] shadow-[0_0_0_1.5px_rgba(226,193,149,0.6),0_0_0_10px_rgba(226,193,149,0.08),0_0_70px_14px_rgba(226,170,100,0.28)]" />

        <svg viewBox="0 0 120 120" className="absolute inset-0 size-full">
          <defs>
            <linearGradient id="candle-wax" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#d9c7a8" />
              <stop offset="0.45" stopColor="#f6ead4" />
              <stop offset="1" stopColor="#bfa98a" />
            </linearGradient>
            <radialGradient id="candle-flame" cx="0.5" cy="0.7" r="0.6">
              <stop offset="0" stopColor="#fffbe8" />
              <stop offset="0.35" stopColor="#ffe08a" />
              <stop offset="0.75" stopColor="#f5a03a" />
              <stop offset="1" stopColor="#e0702a" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="candle-top" cx="0.5" cy="0.3" r="0.7">
              <stop offset="0" stopColor="#ffe7b0" />
              <stop offset="1" stopColor="#e9d6b6" />
            </radialGradient>
          </defs>
          {/* soft pool of light on the table */}
          <ellipse cx="60" cy="96" rx="30" ry="5" fill="#ffcf8a" opacity="0.18" />
          {/* pillar candle, lit from the flame above */}
          <rect x="49" y="62" width="22" height="34" rx="2.5" fill="url(#candle-wax)" />
          <ellipse cx="60" cy="62" rx="11" ry="2.6" fill="url(#candle-top)" />
          <path d="M53 62.5 C53 66 52.4 68.5 51.6 70.5 C50.9 72.3 52.3 73 53 71" fill="none" stroke="#f3e4c8" strokeWidth="1.6" strokeLinecap="round" />
          {/* wick */}
          <path d="M60 61.5 V57" stroke="#3a2418" strokeWidth="1.1" strokeLinecap="round" />
          {/* flame: outer glow, body and bright core */}
          <g className="candle-flame">
            <ellipse cx="60" cy="48" rx="9" ry="13" fill="#ffb45a" opacity="0.25" />
            <path d="M60 36 C64.5 43 66 48 64.6 52.5 C63.6 55.6 61.8 57 60 57 C58.2 57 56.4 55.6 55.4 52.5 C54 48 55.5 43 60 36 Z" fill="url(#candle-flame)" />
            <path d="M60 46 C61.6 49 62 51.4 61.4 53.4 C61 54.6 60.5 55.2 60 55.2 C59.5 55.2 59 54.6 58.6 53.4 C58 51.4 58.4 49 60 46 Z" fill="#fffdf2" opacity="0.9" />
          </g>
        </svg>
      </div>
    </div>
  );
}
