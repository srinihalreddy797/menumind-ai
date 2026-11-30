"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDown, Info, Layers, MousePointerClick, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { ContourLines } from "@/components/art/ContourLines";
import { Chili, LeafSprig, StarAnise } from "@/components/art/Sketches";
import type { BurgerOverlay } from "@/components/home/BurgerScene";
import { BURGER_LAYERS, BURGER_NOTE, type BurgerLayer, type BurgerLayerId } from "@/lib/burger";
import { cn } from "@/lib/utils";

const BurgerScene = dynamic(() => import("@/components/home/BurgerScene"), { ssr: false });

type Mode = "pending" | "3d" | "illustration";

function chooseMode(): Mode {
  try {
    // Phones and touch tablets get the lightweight illustration instead of real-time 3D.
    const small = window.matchMedia("(max-width: 767px)").matches;
    const touchOnly = window.matchMedia("(pointer: coarse)").matches && !window.matchMedia("(pointer: fine)").matches;
    // So do low-end machines (few cores / little memory) and users who asked browsers to save data.
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const lowEnd = (nav.hardwareConcurrency ?? 8) <= 2 || (nav.deviceMemory ?? 8) <= 2 || nav.connection?.saveData === true;
    if (small || touchOnly || lowEnd) return "illustration";

    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") ?? canvas.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return "illustration";
    // Software renderers (no GPU) can't hold a smooth frame rate.
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    const software = /swiftshader|llvmpipe|software/i.test(renderer) && !/[?&]force3d\b/.test(window.location.search);
    // Release the probe context right away; browsers cap how many can be alive.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return software ? "illustration" : "3d";
  } catch {
    return "illustration";
  }
}

export function BurgerStage() {
  const reduceMotion = useReducedMotion();
  const container = useRef<HTMLDivElement>(null);
  const overlay = useRef<BurgerOverlay>({ labels: new Map(), paths: new Map() });
  const hoveredRef = useRef<BurgerLayerId | null>(null);
  const [mode, setMode] = useState<Mode>("pending");
  const [visible, setVisible] = useState(true);
  const [hovered, setHovered] = useState<BurgerLayerId | null>(null);
  const [selected, setSelected] = useState<BurgerLayerId | null>(null);
  const [wholeOpen, setWholeOpen] = useState(false);

  useEffect(() => setMode(chooseMode()), []);

  useEffect(() => {
    const el = container.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "100px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!selected && !wholeOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setSelected(null);
      setWholeOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, wholeOpen]);

  // Stable callbacks so hovering (which re-renders this stage) never re-renders the 3D scene.
  const select = useCallback((id: BurgerLayerId) => {
    setWholeOpen(false);
    setSelected(id);
  }, []);
  const onContextLost = useCallback(() => setMode("illustration"), []);
  const selectedLayer = BURGER_LAYERS.find((l) => l.id === selected) ?? null;

  return (
    <div className="w-full">
      {/* Nothing is laid over the 3D square, so the burger can be framed evenly top and bottom. */}
      <div ref={container} className="relative aspect-square w-full">
        {/* Orbital contours + botanicals carried over from the editorial language */}
        <ContourLines className="absolute inset-[-10%] text-[#c9a884]" seed={11} rings={10} />
        <LeafSprig className="absolute -left-2 top-[8%] size-20 -rotate-12 text-[#5e8a4e]/70 sm:size-24" />
        <Chili className="absolute right-[2%] top-[4%] size-16 rotate-12 text-[#b96143]/80 sm:size-20" />
        <StarAnise className="absolute bottom-[8%] left-[4%] size-14 text-[#9a5a3c]/60 sm:size-16" />

        {mode === "3d" && (
          <>
            <div className="absolute inset-0">
              <BurgerScene
                hovered={hoveredRef}
                onHover={setHovered}
                onSelect={select}
                overlay={overlay}
                animate={!reduceMotion}
                active={visible}
                onContextLost={onContextLost}
              />
            </div>
            <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
              {BURGER_LAYERS.map((layer) => (
                <path
                  key={layer.id}
                  ref={(el) => {
                    if (el) overlay.current.paths.set(layer.id, el);
                    else overlay.current.paths.delete(layer.id);
                  }}
                  fill="none"
                  stroke="#b96143"
                  strokeWidth={1.2}
                  strokeLinecap="round"
                  style={{ opacity: hovered === layer.id ? 1 : 0, transition: "opacity 0.2s" }}
                />
              ))}
            </svg>
            {BURGER_LAYERS.map((layer) => (
              <span
                key={layer.id}
                ref={(el) => {
                  if (el) overlay.current.labels.set(layer.id, el);
                  else overlay.current.labels.delete(layer.id);
                }}
                aria-hidden
                className="pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-2xl bg-[#fbf7f0]/95 px-3.5 py-1.5 text-[#29221d] shadow-[0_0_0_1px_rgba(185,97,67,0.14),0_12px_28px_-12px_rgba(80,48,28,0.5)] backdrop-blur-sm transition-opacity duration-200"
                style={{ opacity: hovered === layer.id ? 1 : 0 }}
              >
                <span className="flex items-center gap-2 font-display text-lg italic leading-tight">
                  <span className="size-2 rounded-full" style={{ background: layer.swatch }} />
                  {layer.name}
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8a4e33]">Click for details</span>
              </span>
            ))}
          </>
        )}

        {mode === "illustration" && <BurgerIllustration selected={selected} onSelect={select} />}

        {/* Keyboard / screen-reader access to every layer */}
        <ul className="sr-only">
          {BURGER_LAYERS.map((layer) => (
            <li key={layer.id}>
              <button type="button" onClick={() => select(layer.id)}>
                {layer.name}: learn more
              </button>
            </li>
          ))}
        </ul>

        <AnimatePresence>
          {selectedLayer && (
            <LayerPanel
              key={selectedLayer.id}
              layer={selectedLayer}
              onClose={() => setSelected(null)}
              onWhole={() => {
                setSelected(null);
                setWholeOpen(true);
              }}
            />
          )}
          {wholeOpen && <WholeBurgerPanel key="whole" onClose={() => setWholeOpen(false)} onSelect={select} />}
        </AnimatePresence>
      </div>

      {/* Hint + whole-dish entry point */}
      <div className="relative z-[1] -mt-2 flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setSelected(null);
            setWholeOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-full bg-[#fbf7f0]/90 px-4 py-2 text-xs font-semibold text-[#29221d] shadow-[0_10px_24px_-14px_rgba(80,48,28,0.5)] transition-colors hover:bg-[#29221d] hover:text-[#fbf7f0]"
        >
          <Layers className="size-3.5" aria-hidden />
          Explore the whole burger
        </button>
        <p className="flex items-center gap-2 text-xs text-ink-muted">
          <MousePointerClick className="size-3.5" aria-hidden />
          {mode === "illustration" ? "Tap a layer to learn more" : "Hover a layer · click to learn more"}
        </p>
      </div>
    </div>
  );
}

const panelClass =
  "absolute inset-x-[4%] bottom-[8%] z-10 rounded-[1.75rem] bg-[#fbf7f0]/95 p-6 text-[#29221d] shadow-[0_0_0_1px_rgba(185,97,67,0.12),0_30px_60px_-30px_rgba(80,48,28,0.55)] backdrop-blur sm:inset-x-[10%]";

function PanelShell({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  return (
    <motion.aside
      role="dialog"
      aria-label={label}
      initial={{ opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.98 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className={panelClass}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        autoFocus
        className="absolute right-4 top-4 grid size-9 place-items-center rounded-full text-ink-muted transition-colors hover:bg-ink/5 hover:text-ink"
      >
        <X className="size-4" />
      </button>
      {children}
    </motion.aside>
  );
}

function LayerPanel({ layer, onClose, onWhole }: { layer: BurgerLayer; onClose: () => void; onWhole: () => void }) {
  return (
    <PanelShell label={`${layer.name}: ingredient details`} onClose={onClose}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#8a4e33]">Ingredient</p>
      <h3 className="mt-2 flex items-center gap-3 pr-10 font-display text-3xl leading-tight">
        <span aria-hidden className="size-3 rounded-full" style={{ background: layer.swatch }} />
        {layer.name}
      </h3>
      <p className="mt-3 text-[15px] leading-relaxed text-[#4a403a]">{layer.role}</p>
      <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-[#5e5650]">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        No allergen information: this showcase burger isn&apos;t on a restaurant menu, and MenuMind only states allergens from real menu data.
      </p>
      <button type="button" onClick={onWhole} className="mt-5 text-sm font-semibold text-[#8e4429] underline-offset-4 hover:underline">
        See the whole burger
      </button>
    </PanelShell>
  );
}

function WholeBurgerPanel({ onClose, onSelect }: { onClose: () => void; onSelect: (id: BurgerLayerId) => void }) {
  return (
    <PanelShell label="The showcase burger" onClose={onClose}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#8a4e33]">Dish intelligence · showcase</p>
      <h3 className="mt-2 pr-10 font-display text-3xl leading-tight">The layered burger</h3>
      <ol className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
        {BURGER_LAYERS.map((layer, i) => (
          <li key={layer.id}>
            <button type="button" onClick={() => onSelect(layer.id)} className="flex items-center gap-2 text-left text-sm hover:text-[#8e4429]">
              <span className="font-display text-sm italic text-[#8e4429]">{String(i + 1).padStart(2, "0")}</span>
              {layer.name}
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-xs leading-relaxed text-[#5e5650]">{BURGER_NOTE}</p>
      <a href="#restaurants" onClick={onClose} className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#29221d] px-5 py-2.5 text-sm font-semibold text-[#fbf7f0] transition-colors hover:bg-[#8e4429]">
        Choose a restaurant, read real dishes
        <ArrowDown className="size-4" aria-hidden />
      </a>
    </PanelShell>
  );
}

/* ---------- Lightweight SVG illustration (phones, no WebGL) ---------- */

function BurgerIllustration({ selected, onSelect }: { selected: BurgerLayerId | null; onSelect: (id: BurgerLayerId) => void }) {
  const [hover, setHover] = useState<BurgerLayerId | null>(null);
  // y centre of each layer in the 400x440 drawing, top to bottom.
  const Y: Record<BurgerLayerId, number> = { "top-bun": 70, lettuce: 140, tomato: 182, cheese: 222, patty: 268, "onion-sauce": 316, "bottom-bun": 360 };

  const shapes: Record<BurgerLayerId, ReactNode> = {
    "top-bun": (
      <>
        <path d="M70 100 C70 40 130 22 200 22 C270 22 330 40 330 100 C330 112 280 118 200 118 C120 118 70 112 70 100 Z" fill="url(#bun)" />
        {Array.from({ length: 22 }, (_, i) => (
          <ellipse key={i} cx={110 + ((i * 53) % 180)} cy={44 + ((i * 29) % 52)} rx={4.2} ry={2} fill="#f5e9c9" transform={`rotate(${(i * 37) % 180} ${110 + ((i * 53) % 180)} ${44 + ((i * 29) % 52)})`} />
        ))}
      </>
    ),
    lettuce: <path d="M58 140 q14 -16 28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 q-8 14 -142 16 q-134 -2 -142 -16 Z" fill="url(#leaf)" />,
    tomato: (
      <>
        {[120, 200, 280].map((cx) => (
          <g key={cx}>
            <ellipse cx={cx} cy={182} rx={46} ry={13} fill="#c2261a" />
            <ellipse cx={cx} cy={179} rx={42} ry={10} fill="#e2503a" />
            <ellipse cx={cx} cy={179} rx={18} ry={4} fill="#f07d5e" />
          </g>
        ))}
      </>
    ),
    cheese: <path d="M80 214 L320 214 L330 226 L300 228 L296 246 L282 230 L200 232 L120 230 L108 250 L100 230 L70 226 Z" fill="#f2b234" />,
    patty: (
      <>
        <ellipse cx={200} cy={272} rx={136} ry={26} fill="#3f2213" />
        <ellipse cx={200} cy={262} rx={134} ry={22} fill="#5b301a" />
        {[-60, -20, 20, 60].map((dx) => (
          <path key={dx} d={`M${170 + dx} 250 L${210 + dx} 274`} stroke="#24130b" strokeWidth={5} strokeLinecap="round" />
        ))}
      </>
    ),
    "onion-sauce": (
      <>
        <path d="M66 316 q30 -14 60 -2 t60 -2 t60 2 t60 -2 t30 2 q-8 16 -134 18 q-126 -2 -136 -16 Z" fill="#d4532a" />
        {[150, 210, 260].map((cx, i) => (
          <ellipse key={cx} cx={cx} cy={309 - i} rx={24 - i * 3} ry={6} fill="none" stroke="#f1e2ee" strokeWidth={5} />
        ))}
      </>
    ),
    "bottom-bun": <path d="M72 352 C72 346 130 342 200 342 C270 342 328 346 328 352 L322 378 C318 392 270 398 200 398 C130 398 82 392 78 378 Z" fill="url(#bunBottom)" />,
  };

  return (
    <div className="absolute inset-[8%] flex items-center justify-center">
      <svg viewBox="0 0 400 440" className="h-full w-full overflow-visible" role="group" aria-label="Exploded burger: tap a layer">
        <defs>
          <radialGradient id="bun" cx="45%" cy="25%" r="80%">
            <stop offset="0%" stopColor="#e9b46a" />
            <stop offset="70%" stopColor="#b8692b" />
            <stop offset="100%" stopColor="#9a5420" />
          </radialGradient>
          <linearGradient id="bunBottom" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f2d9a6" />
            <stop offset="25%" stopColor="#e0a85c" />
            <stop offset="100%" stopColor="#b8692b" />
          </linearGradient>
          <linearGradient id="leaf" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8fbf5a" />
            <stop offset="100%" stopColor="#4c8a2b" />
          </linearGradient>
        </defs>
        <ellipse cx={200} cy={418} rx={150} ry={12} fill="rgba(80,48,28,0.16)" />
        {BURGER_LAYERS.slice().reverse().map((layer) => {
          const active = hover === layer.id || selected === layer.id;
          return (
            <g
              key={layer.id}
              role="button"
              tabIndex={0}
              aria-label={`${layer.name}: learn more`}
              onClick={() => onSelect(layer.id)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onSelect(layer.id))}
              onPointerEnter={() => setHover(layer.id)}
              onPointerLeave={() => setHover(null)}
              className="cursor-pointer outline-none transition-transform duration-300 focus-visible:[filter:drop-shadow(0_0_6px_rgba(185,97,67,0.6))]"
              style={{ transformOrigin: `200px ${Y[layer.id]}px`, transform: active ? "scale(1.05)" : undefined, transformBox: "view-box" }}
            >
              {shapes[layer.id]}
              <text
                x={346}
                y={Y[layer.id] + 4}
                className={cn("font-display italic transition-opacity", active ? "opacity-100" : "opacity-0")}
                fontSize={17}
                fill="#29221d"
              >
                {layer.name}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
