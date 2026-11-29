import { forwardRef, useId } from "react";

/**
 * "How it works" river: a stream of warm liquid (burgundy, copper, burnt orange, gold light)
 * poured from a copper vessel at the top and winding down the section through every step.
 *
 * Pure SVG for performance: layered strokes give depth (deep edge, glowing body, inner sheen,
 * soft shadow) and dashed highlight layers slide downstream with cheap CSS stroke-dashoffset
 * animations, so it reads as moving liquid. A mask (driven by scroll in StoryLine) reveals the
 * river down the page. Flow animations only run while the section is on screen ([data-flowing]).
 */

/** Pour stream height above the river's source, in px. */
export const POUR = 96;

type Props = { d: string; w: number; h: number; source: { x: number; y: number } };

export const LiquidRiver = forwardRef<SVGPathElement, Props>(function LiquidRiver({ d, w, h, source }, revealRef) {
  const id = useId().replace(/:/g, "");
  const body = `river-body-${id}`;
  const edge = `river-edge-${id}`;
  const pour = `river-pour-${id}`;
  const soft = `river-soft-${id}`;
  const reveal = `river-reveal-${id}`;
  const flow = (cycle: number) => ({ "--cycle": `${cycle}px` }) as React.CSSProperties;
  const stream = `M${source.x} ${source.y - POUR} C${source.x + 1.5} ${source.y - POUR * 0.6} ${source.x - 1.5} ${source.y - POUR * 0.3} ${source.x} ${source.y + 4}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full overflow-visible">
      <defs>
        {/* Colour drifts along the river's length: burgundy → copper → burnt orange → burgundy… */}
        <linearGradient id={body} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={h}>
          <stop offset="0" stopColor="#7a1d2b" />
          <stop offset="0.18" stopColor="#a5452c" />
          <stop offset="0.36" stopColor="#c45f2a" />
          <stop offset="0.52" stopColor="#8a2430" />
          <stop offset="0.7" stopColor="#b2512d" />
          <stop offset="0.86" stopColor="#c86a30" />
          <stop offset="1" stopColor="#8c2a2c" />
        </linearGradient>
        <linearGradient id={edge} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={h}>
          <stop offset="0" stopColor="#3f0b16" />
          <stop offset="0.5" stopColor="#521219" />
          <stop offset="1" stopColor="#4a1316" />
        </linearGradient>
        <linearGradient id={pour} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5a1420" />
          <stop offset="0.45" stopColor="#c86a30" />
          <stop offset="0.6" stopColor="#f2c38a" />
          <stop offset="1" stopColor="#7a1d2b" />
        </linearGradient>
        <filter id={soft} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        {/* Scroll reveal: a wide stroke along the river, drawn by StoryLine. */}
        <mask id={reveal} maskUnits="userSpaceOnUse" x={-300} y={-POUR - 200} width={w + 600} height={h + POUR + 400}>
          <path ref={revealRef} d={d} fill="none" stroke="#fff" strokeWidth={58} strokeLinecap="round" pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: 1 }} />
        </mask>
      </defs>

      {/* The pour: a thin twisting stream falling from the vessel into the river's source. */}
      <g strokeLinecap="round" fill="none">
        <path d={stream} stroke={`url(#${pour})`} strokeWidth={9} />
        <path d={stream} stroke="#ffe7c4" strokeWidth={2} strokeDasharray="10 26" className="river-glint" style={flow(36)} opacity={0.8} />
        <ellipse cx={source.x} cy={source.y + 6} rx={26} ry={7} stroke="#e8b26a" strokeWidth={1.2} className="pour-ring" />
        <ellipse cx={source.x} cy={source.y + 6} rx={26} ry={7} stroke="#e8b26a" strokeWidth={1.2} className="pour-ring pour-ring-late" />
      </g>

      <g mask={`url(#${reveal})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* soft shadow on the paper */}
        <path d={d} stroke="#5a1a16" strokeOpacity={0.2} strokeWidth={46} filter={`url(#${soft})`} transform="translate(0 6)" />
        {/* depth: a soft darker rim (not an outline), the glowing body, a warm core */}
        <path d={d} stroke={`url(#${edge})`} strokeOpacity={0.55} strokeWidth={44} />
        <path d={d} stroke={`url(#${body})`} strokeWidth={39} strokeOpacity={0.96} />
        <path d={d} stroke="#d97b42" strokeOpacity={0.4} strokeWidth={18} transform="translate(-3 -3)" />
        {/* glossy surface: a continuous soft reflection along the lit side */}
        <path d={d} stroke="#ffd9ae" strokeOpacity={0.3} strokeWidth={6} transform="translate(-8 -7)" />
        {/* moving liquid: slow dark currents, golden glints, fine ripples, sparkles */}
        <path d={d} stroke="#3d0a14" strokeOpacity={0.3} strokeWidth={8} strokeDasharray="140 260" className="river-current" style={flow(400)} />
        <path d={d} stroke="#f5cf9c" strokeOpacity={0.8} strokeWidth={3.2} strokeDasharray="70 160" className="river-glint" style={flow(230)} transform="translate(-8 -6)" />
        <path d={d} stroke="#fff1dc" strokeOpacity={0.55} strokeWidth={1.5} strokeDasharray="18 90" className="river-ripple" style={flow(108)} transform="translate(9 5)" />
        <path d={d} stroke="#ffe9c8" strokeWidth={2.6} strokeDasharray="1 121" className="river-sparkle" style={flow(122)} transform="translate(-4 -9)" />
      </g>
    </svg>
  );
});

/** A copper pouring vessel, tilted so its spout sits at (150, 69) of its 160x140 box. */
export function PourVessel({ className, style }: { className?: string; style?: React.CSSProperties }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 160 140" aria-hidden className={className} style={style}>
      <defs>
        <linearGradient id={`copper-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5c1e12" />
          <stop offset="0.32" stopColor="#a54a2a" />
          <stop offset="0.5" stopColor="#f0b37b" />
          <stop offset="0.62" stopColor="#b8582f" />
          <stop offset="1" stopColor="#4e1a10" />
        </linearGradient>
        <radialGradient id={`inside-${id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#7a1d2b" />
          <stop offset="1" stopColor="#3f0b16" />
        </radialGradient>
      </defs>
      <g className="pour-vessel" style={{ transformOrigin: "80px 70px" }}>
        <g transform="rotate(50 80 70)">
          {/* handle */}
          <path d="M61 44 C40 40 30 64 45 80" fill="none" stroke={`url(#copper-${id})`} strokeWidth={6} strokeLinecap="round" />
          {/* body */}
          <path d="M62 30 C60 44 44 54 42 78 C40 104 58 124 80 124 C102 124 120 104 118 78 C116 54 100 44 98 30 Z" fill={`url(#copper-${id})`} />
          {/* spout */}
          <path d="M97 27 C106 25 116 21 124 15 C121 26 110 34 99 38 Z" fill={`url(#copper-${id})`} />
          {/* rim and liquid inside */}
          <ellipse cx="80" cy="30" rx="19" ry="5" fill={`url(#inside-${id})`} stroke="#e7a66f" strokeWidth="1.2" />
          {/* engraved bands and a highlight */}
          <path d="M44 86 C60 94 100 94 116 86" fill="none" stroke="#f3c48f" strokeOpacity="0.55" strokeWidth="1.2" />
          <path d="M46 74 C62 81 98 81 114 74" fill="none" stroke="#3f140c" strokeOpacity="0.35" strokeWidth="1" />
          <path d="M66 50 C58 62 56 80 60 98" fill="none" stroke="#fff0dc" strokeOpacity="0.55" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}
