"use client";

import { lazy, Suspense, useEffect, useState } from "react";

import { COMPANION_SRC } from "@/components/companion/riveContract";
import { cn } from "@/lib/utils";

const CompanionRive = lazy(() => import("@/components/companion/CompanionRive"));

/**
 * Decorative animated companion beside the full chat (desktop only). Plays the Rive file at
 * `public/stormbreaker.riv` and reacts to the chat: hover, voice listening and each new answer
 * (see components/companion/riveContract.ts for the names the file must use).
 *
 * Renders nothing until that file exists, or if it fails to load. Purely visual: it never
 * receives focus and never covers the messages, the input or the voice controls.
 */
export function StormbreakerCompanion({
  listening,
  responseKey,
  media,
  className,
}: {
  listening: boolean;
  responseKey: string | null;
  /** Only load and show on screens matching this media query (e.g. wide enough for free space). */
  media?: string;
  className?: string;
}) {
  const [available, setAvailable] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [fits, setFits] = useState(false);

  useEffect(() => {
    if (!media) return setFits(true);
    const query = window.matchMedia(media);
    const update = () => setFits(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [media]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // Only load the Rive runtime when the screen has room for it and the asset is actually there.
  useEffect(() => {
    if (!fits) return setAvailable(false);
    const controller = new AbortController();
    fetch(COMPANION_SRC, { method: "HEAD", signal: controller.signal })
      .then((res) => setAvailable(res.ok && !(res.headers.get("content-type") ?? "").includes("text/html")))
      .catch(() => setAvailable(false));
    return () => controller.abort();
  }, [fits]);

  if (!available) return null;

  return (
    <div aria-hidden className={cn("companion-enter pointer-events-none", reducedMotion && "companion-still", className)}>
      {/* Only the artwork itself takes the pointer (for hover); the empty area around it stays click-through. */}
      <div className="pointer-events-auto size-full">
        <Suspense fallback={null}>
          <CompanionRive
            listening={listening}
            responseKey={responseKey}
            reducedMotion={reducedMotion}
            onFailed={() => setAvailable(false)}
          />
        </Suspense>
      </div>
    </div>
  );
}
