"use client";

import { Fit, Layout, RuntimeLoader, useRive, useStateMachineInput, type Rive } from "@rive-app/react-canvas";
import { useEffect, useRef, useState } from "react";

import { COMPANION_SRC, INPUT_HOVER, INPUT_LISTENING, INPUT_RESPOND, STATE_MACHINE } from "@/components/companion/riveContract";

// Serve Rive's engine from this site (public/rive/<version>/, copied from node_modules/@rive-app/canvas)
// instead of the runtime's default public CDN. Re-copy both files when upgrading @rive-app/react-canvas.
RuntimeLoader.setWasmUrl("/rive/2.54.0/rive.wasm");
RuntimeLoader.setWasmFallbackUrl("/rive/2.54.0/rive_fallback.wasm");

/**
 * The Rive canvas itself. Loaded lazily by StormbreakerCompanion only once the `.riv` file is known
 * to exist, so the Rive runtime never downloads when there's no animation to show.
 *
 * Runs the "Companion" state machine when the file has one. If it doesn't, it plays the file's
 * default animation and logs one warning naming the state machines it did find, so a misnamed
 * state machine is easy to spot instead of the companion silently disappearing.
 */
export default function CompanionRive({
  listening,
  responseKey,
  reducedMotion,
  onFailed,
}: {
  listening: boolean;
  /** Changes each time a new answer arrives; every change fires the "respond" trigger once. */
  responseKey: string | null;
  reducedMotion: boolean;
  onFailed: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [hasMachine, setHasMachine] = useState(false);

  const { rive, RiveComponent } = useRive({
    src: COMPANION_SRC,
    autoplay: false,
    layout: new Layout({ fit: Fit.Contain }),
    onLoadError: onFailed,
    onRiveReady: (instance: Rive) => {
      const found = instance.stateMachineNames ?? [];
      const ok = found.includes(STATE_MACHINE);
      setHasMachine(ok);
      if (!ok) {
        console.warn(
          `[companion] ${COMPANION_SRC} has no "${STATE_MACHINE}" state machine (found: ${found.join(", ") || "none"}). ` +
            "Playing its default animation; hover, listening and respond won't react until it's renamed.",
        );
      }
      // Reduced motion: keep the first frame only, never play.
      if (!reducedMotion) {
        if (ok) instance.play(STATE_MACHINE);
        else instance.play();
      }
    },
  });

  // Inputs exist only when the state machine does; missing inputs are skipped (null).
  const machine = hasMachine ? STATE_MACHINE : undefined;
  const hover = useStateMachineInput(rive, machine, INPUT_HOVER);
  const listen = useStateMachineInput(rive, machine, INPUT_LISTENING);
  const respond = useStateMachineInput(rive, machine, INPUT_RESPOND);

  useEffect(() => {
    if (hover) hover.value = hovered;
  }, [hover, hovered]);

  useEffect(() => {
    if (listen) listen.value = listening;
  }, [listen, listening]);

  // Fire "respond" for each new answer, but not for the one already showing when the page loads.
  const lastResponse = useRef(responseKey);
  useEffect(() => {
    if (!respond || !responseKey || responseKey === lastResponse.current) return;
    lastResponse.current = responseKey;
    if (!reducedMotion) respond.fire();
  }, [respond, responseKey, reducedMotion]);

  // Pause while off screen or in a background tab; resume when visible again.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!rive || !el || reducedMotion) return;
    let onScreen = true;
    const sync = () => (onScreen && document.visibilityState === "visible" ? rive.play() : rive.pause());
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    observer.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [rive, reducedMotion]);

  return (
    <div
      ref={box}
      className="size-full"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <RiveComponent aria-hidden className="size-full" />
    </div>
  );
}
