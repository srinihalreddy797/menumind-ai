"use client";

import { useEffect, useRef } from "react";

/**
 * Over food photos (any element with `data-cursor="Label"`), the cursor becomes a small
 * terracotta disc carrying that label. Mouse / trackpad only; touch devices never see it.
 * With reduced motion the disc follows exactly instead of gliding.
 */
export function FoodCursor() {
  const dot = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const el = dot.current;
    const text = label.current;
    if (!el || !text) return;
    const glide = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;

    const target = { x: 0, y: 0 };
    const pos = { x: 0, y: 0 };
    let active = false;
    let frame = 0;

    const render = () => {
      const k = glide ? 0.22 : 1;
      pos.x += (target.x - pos.x) * k;
      pos.y += (target.y - pos.y) * k;
      el.style.translate = `${pos.x}px ${pos.y}px`;
      frame = Math.abs(target.x - pos.x) + Math.abs(target.y - pos.y) > 0.3 ? requestAnimationFrame(render) : 0;
    };

    const hide = () => {
      active = false;
      delete el.dataset.on;
      root.classList.remove("food-cursor");
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const zone = (event.target as Element | null)?.closest?.<HTMLElement>("[data-cursor]");
      target.x = event.clientX;
      target.y = event.clientY;
      if (zone) {
        if (!active) {
          // Appear right where the pointer is, not gliding in from the last zone.
          pos.x = target.x;
          pos.y = target.y;
        }
        text.textContent = zone.dataset.cursor ?? "";
        active = true;
        el.dataset.on = "";
        root.classList.add("food-cursor");
      } else if (active) {
        hide();
      }
      if (!frame) frame = requestAnimationFrame(render);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", hide);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", hide);
      root.classList.remove("food-cursor");
    };
  }, []);

  return (
    <div ref={dot} aria-hidden className="food-cursor-dot">
      <span ref={label} />
    </div>
  );
}
