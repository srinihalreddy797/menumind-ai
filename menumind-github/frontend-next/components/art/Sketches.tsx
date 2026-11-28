import type { SVGProps } from "react";

/**
 * Hand-drawn style botanical and kitchen line illustrations.
 * Single-weight strokes in currentColor so they inherit terracotta / charcoal.
 */

type SketchProps = SVGProps<SVGSVGElement> & { title?: string };

function Sketch({ title, children, viewBox = "0 0 120 120", ...props }: SketchProps) {
  return (
    <svg
      viewBox={viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.3}
      strokeLinecap="round"
      strokeLinejoin="round"
      vectorEffect="non-scaling-stroke"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      {...props}
    >
      {title && <title>{title}</title>}
      {children}
    </svg>
  );
}

/** Curry-leaf sprig. */
export function LeafSprig(props: SketchProps) {
  return (
    <Sketch {...props}>
      <path d="M18 104 C40 80 62 56 102 16" />
      {[
        [34, 86, -1],
        [46, 72, 1],
        [58, 59, -1],
        [70, 46, 1],
        [82, 34, -1],
      ].map(([x, y, side], i) => (
        <g key={i}>
          <path d={`M${x} ${y} C${x + 6 * side - 8} ${y - 18} ${x + 22 * side} ${y - 20} ${x + 26 * side} ${y - 8} C${x + 18 * side} ${y - 2} ${x + 6 * side} ${y + 2} ${x} ${y} Z`} />
          <path d={`M${x} ${y} L${x + 18 * side} ${y - 10}`} strokeWidth={0.9} />
        </g>
      ))}
    </Sketch>
  );
}

/** Chilli pepper. */
export function Chili(props: SketchProps) {
  return (
    <Sketch {...props}>
      <path d="M30 34 C28 26 34 20 42 22 C46 14 54 12 60 16" />
      <path d="M38 30 C58 30 92 54 98 94 C99 102 92 104 88 98 C76 74 54 54 34 44 C26 40 28 30 38 30 Z" />
      <path d="M46 40 C62 48 80 64 90 88" strokeWidth={0.8} />
    </Sketch>
  );
}

/** Star anise. */
export function StarAnise(props: SketchProps) {
  const petals = Array.from({ length: 8 }, (_, i) => (i * Math.PI * 2) / 8);
  return (
    <Sketch {...props}>
      {petals.map((a, i) => {
        const tip = [60 + Math.cos(a) * 44, 60 + Math.sin(a) * 44];
        const l = [60 + Math.cos(a - 0.32) * 18, 60 + Math.sin(a - 0.32) * 18];
        const r = [60 + Math.cos(a + 0.32) * 18, 60 + Math.sin(a + 0.32) * 18];
        const seed = [60 + Math.cos(a) * 26, 60 + Math.sin(a) * 26];
        return (
          <g key={i}>
            <path d={`M${l[0].toFixed(1)} ${l[1].toFixed(1)} Q${tip[0].toFixed(1)} ${tip[1].toFixed(1)} ${tip[0].toFixed(1)} ${tip[1].toFixed(1)} Q${tip[0].toFixed(1)} ${tip[1].toFixed(1)} ${r[0].toFixed(1)} ${r[1].toFixed(1)}`} />
            <circle cx={seed[0]} cy={seed[1]} r={3.2} strokeWidth={0.9} />
          </g>
        );
      })}
      <circle cx={60} cy={60} r={8} />
    </Sketch>
  );
}

/** Garlic bulb. */
export function Garlic(props: SketchProps) {
  return (
    <Sketch {...props}>
      <path d="M60 14 C58 22 56 28 54 32" />
      <path d="M54 32 C30 38 18 62 24 82 C30 102 50 108 60 106 C70 108 90 102 96 82 C102 62 90 38 66 32 C62 30 58 30 54 32 Z" />
      <path d="M60 34 C50 54 48 80 56 104" strokeWidth={0.9} />
      <path d="M62 34 C76 52 80 80 70 104" strokeWidth={0.9} />
      <path d="M40 46 C32 62 32 84 42 100" strokeWidth={0.8} />
      <path d="M50 106 C54 110 66 110 70 106" strokeWidth={0.8} />
    </Sketch>
  );
}

/** Lemon slice. */
export function LemonSlice(props: SketchProps) {
  return (
    <Sketch {...props}>
      <circle cx={60} cy={60} r={44} />
      <circle cx={60} cy={60} r={36} strokeWidth={0.9} />
      {Array.from({ length: 9 }, (_, i) => {
        const a = (i * Math.PI * 2) / 9;
        return (
          <path
            key={i}
            d={`M${(60 + Math.cos(a) * 6).toFixed(1)} ${(60 + Math.sin(a) * 6).toFixed(1)} L${(60 + Math.cos(a) * 33).toFixed(1)} ${(60 + Math.sin(a) * 33).toFixed(1)}`}
            strokeWidth={0.9}
          />
        );
      })}
    </Sketch>
  );
}

/** Cardamom pod. */
export function Cardamom(props: SketchProps) {
  return (
    <Sketch {...props}>
      <path d="M24 70 C30 40 70 24 96 34 C100 36 100 42 96 46 C80 72 50 90 30 84 C24 82 22 76 24 70 Z" />
      <path d="M30 76 C50 62 72 48 94 38" strokeWidth={0.9} />
      <path d="M96 34 C100 30 104 28 108 30" />
    </Sketch>
  );
}

/** Steaming bowl, for "discover". */
export function BowlSketch(props: SketchProps) {
  return (
    <Sketch {...props}>
      <path d="M16 58 H104 C102 84 84 100 60 100 C36 100 18 84 16 58 Z" />
      <path d="M44 100 L40 108 H80 L76 100" />
      <path d="M44 46 C38 38 50 32 44 22" strokeWidth={0.9} />
      <path d="M60 46 C54 36 66 30 60 18" strokeWidth={0.9} />
      <path d="M76 46 C70 38 82 32 76 22" strokeWidth={0.9} />
    </Sketch>
  );
}

/** QR code doodle, for "scan". */
export function QrSketch(props: SketchProps) {
  return (
    <Sketch {...props}>
      <rect x={18} y={18} width={30} height={30} rx={4} />
      <rect x={72} y={18} width={30} height={30} rx={4} />
      <rect x={18} y={72} width={30} height={30} rx={4} />
      <rect x={27} y={27} width={12} height={12} rx={1} strokeWidth={0.9} />
      <rect x={81} y={27} width={12} height={12} rx={1} strokeWidth={0.9} />
      <rect x={27} y={81} width={12} height={12} rx={1} strokeWidth={0.9} />
      <path d="M72 74 H82 M90 74 H102 M72 86 H78 M86 86 H96 M74 98 H90 M96 96 V102" />
    </Sketch>
  );
}

/** Magnifier over a leaf, for "understand". */
export function LensSketch(props: SketchProps) {
  return (
    <Sketch {...props}>
      <circle cx={50} cy={50} r={30} />
      <path d="M72 72 L102 102" strokeWidth={2} />
      <path d="M36 62 C36 46 48 34 64 34 C64 50 52 62 36 62 Z" strokeWidth={0.9} />
      <path d="M36 62 L56 42" strokeWidth={0.8} />
    </Sketch>
  );
}

/** Order pad, for "order". */
export function OrderSketch(props: SketchProps) {
  return (
    <Sketch {...props}>
      <path d="M30 14 H90 V106 L80 100 L70 106 L60 100 L50 106 L40 100 L30 106 Z" />
      <path d="M42 36 H78 M42 50 H78 M42 64 H66" strokeWidth={0.9} />
      <path d="M44 82 L52 88 L66 74" />
    </Sketch>
  );
}

/** Speech bubble with a sound wave, for "ask". */
export function AskSketch(props: SketchProps) {
  return (
    <Sketch {...props}>
      <path d="M22 26 H98 C102 26 104 28 104 32 V74 C104 78 102 80 98 80 H52 L34 98 V80 H22 C18 80 16 78 16 74 V32 C16 28 18 26 22 26 Z" />
      <path d="M40 53 V53 M50 46 V60 M60 40 V66 M70 46 V60 M80 53 V53" strokeWidth={1.8} />
    </Sketch>
  );
}

/** Little restaurant front with a scalloped awning, for "identify the restaurant". */
export function StorefrontSketch(props: SketchProps) {
  return (
    <Sketch {...props}>
      <path d="M18 44 L26 24 H94 L102 44" />
      <path d="M18 44 C18 52 34 52 34 44 C34 52 50 52 50 44 C50 52 66 52 66 44 C66 52 82 52 82 44 C82 52 98 52 98 44 C98 50 102 50 102 44" />
      <path d="M24 52 V102 H96 V52" />
      <path d="M36 102 V70 H56 V102" strokeWidth={0.9} />
      <rect x={66} y={64} width={20} height={16} rx={2} strokeWidth={0.9} />
      <path d="M44 34 H76" strokeWidth={0.8} />
    </Sketch>
  );
}
