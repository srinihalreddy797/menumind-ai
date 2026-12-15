"use client";

import type { MotionValue } from "framer-motion";
import { useEffect, useRef, useState } from "react";

/**
 * Scroll-scrubbed footage: a pre-rendered clip cut into still frames, drawn to a canvas at the
 * frame that matches the scroll position (forwards and backwards). This is how premium
 * "exploded view" product pages get photographic motion that follows the scroll exactly.
 *
 * Frames load progressively (every 4th first, then the rest), so a usable sequence appears fast
 * and fills in. The canvas glides towards the target frame, so wheel steps play as motion.
 */
export function FrameSequence({
  progress,
  frames,
  src,
  from = 0,
  to = 1,
  heightShare = 0.85,
  disabled = false,
  className,
}: {
  progress: MotionValue<number>;
  /** Number of frames. */
  frames: number;
  /** Frame URL for a 1-based index. */
  src: (index: number) => string;
  /** The progress range the clip plays across. */
  from?: number;
  to?: number;
  /** How much of the canvas height the frame fills (the whole frame stays visible on wide screens). */
  heightShare?: number;
  /** Load and draw nothing (e.g. reduced motion, where the footage is never shown). */
  disabled?: boolean;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const images = useRef<(HTMLImageElement | null)[]>([]);
  const [ready, setReady] = useState(false);

  // Progressive preload: a coarse pass first, then the in-between frames.
  useEffect(() => {
    if (disabled) return;
    let cancelled = false;
    // Switching frame sets (e.g. SD ↔ HD on resize) keeps the frames already loaded on screen until
    // the new set's frames replace them, so the canvas never goes blank.
    if (images.current.length !== frames) images.current = new Array(frames).fill(null);
    const order: number[] = [];
    for (let i = 0; i < frames; i += 4) order.push(i);
    for (let i = 0; i < frames; i++) if (i % 4) order.push(i);
    let next = 0;
    const loadOne = () => {
      if (cancelled || next >= order.length) return;
      const i = order[next++];
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (cancelled) return;
        images.current[i] = img;
        // Ready as soon as any frame is in (a missing first frame must not block the whole sequence).
        setReady(true);
        loadOne();
      };
      img.onerror = loadOne;
      img.src = src(i + 1);
    };
    // A few requests in parallel.
    for (let k = 0; k < 6; k++) loadOne();
    return () => {
      cancelled = true;
    };
  }, [frames, src, disabled]);

  useEffect(() => {
    if (!ready) return;
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    let raf = 0;
    let shown = -1;
    let current = frameAt(progress.get());

    function frameAt(p: number) {
      const t = Math.min(1, Math.max(0, (p - from) / (to - from)));
      return t * (frames - 1);
    }

    /** Nearest loaded frame to i (frames still loading fall back to a neighbour). */
    function nearest(i: number) {
      for (let d = 0; d < frames; d++) {
        if (images.current[i - d]) return i - d;
        if (images.current[i + d]) return i + d;
      }
      return -1;
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { width, height } = el.getBoundingClientRect();
      el.width = Math.round(width * dpr);
      el.height = Math.round(height * dpr);
      shown = -1;
    };
    resize();
    window.addEventListener("resize", resize);

    // Only draw while the canvas is on screen.
    let onScreen = true;
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen && !raf) raf = requestAnimationFrame(draw);
    });
    observer.observe(el);

    const draw = () => {
      raf = 0;
      if (!onScreen) return;
      // Ease towards the scroll position.
      const target = frameAt(progress.get());
      current += (target - current) * 0.22;
      if (Math.abs(target - current) < 0.01) current = target;
      const index = nearest(Math.round(current));
      if (index >= 0 && index !== shown) {
        const img = images.current[index]!;
                // The frame fills `heightShare` of the height, centred. On wide screens it's never wider
        // than the canvas (the whole shot stays visible); on phones the sides may crop. The page
        // masks the edges so the frame melts into the background.
        const byHeight = (el.height * heightShare) / img.naturalHeight;
        const wideScreen = el.width / el.height >= 1.2;
        const scale = wideScreen ? Math.min(byHeight, el.width / img.naturalWidth) : byHeight;
        const w = img.naturalWidth * scale;
        const h = img.naturalHeight * scale;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.clearRect(0, 0, el.width, el.height);
        ctx.drawImage(img, (el.width - w) / 2, (el.height - h) / 2, w, h);
        shown = index;
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, [ready, progress, frames, from, to, heightShare]);

  return <canvas ref={canvas} aria-hidden className={className} />;
}
