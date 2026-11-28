"use client";

import { useEffect } from "react";

/**
 * Lenis smooth scrolling for long editorial pages. Skipped for reduced-motion
 * users and touch devices (native momentum scrolling is better there).
 * Keeps GSAP ScrollTrigger in sync when it is present.
 */
export function SmoothScroll() {
  useEffect(() => {
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      window.matchMedia("(pointer: coarse)").matches
    ) {
      return;
    }

    let frame = 0;
    let destroy = () => {};

    void (async () => {
      const [{ default: Lenis }, { ScrollTrigger }] = await Promise.all([
        import("lenis"),
        import("gsap/ScrollTrigger"),
      ]);
      const lenis = new Lenis({ duration: 1.15, smoothWheel: true, anchors: { offset: 0 } });
      lenis.on("scroll", ScrollTrigger.update);
      // Lets in-page journey buttons scroll the same way anchor links do.
      (window as Window & { __lenis?: unknown }).__lenis = lenis;
      const raf = (time: number) => {
        lenis.raf(time);
        frame = requestAnimationFrame(raf);
      };
      frame = requestAnimationFrame(raf);
      destroy = () => {
        cancelAnimationFrame(frame);
        delete (window as Window & { __lenis?: unknown }).__lenis;
        lenis.destroy();
      };
    })();

    return () => destroy();
  }, []);

  return null;
}
