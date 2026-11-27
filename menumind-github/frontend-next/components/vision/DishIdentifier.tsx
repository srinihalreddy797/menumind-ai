"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Camera, CircleAlert, ImageUp, LoaderCircle, MessageCircle, RotateCcw, SearchX, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { DishCard } from "@/components/menu/DishCard";
import { Button, ButtonLink } from "@/components/ui/Button";
import { describeVisionError, identifyDish, type VisionResult } from "@/lib/api/vision";
import { ImagePrepError, prepareImage, type PreparedImage } from "@/lib/image";
import { restaurantHref } from "@/lib/navigation";
import { cn } from "@/lib/utils";

type State =
  | { phase: "idle" }
  | { phase: "preparing" }
  | { phase: "analysing"; image: PreparedImage }
  | { phase: "result"; image: PreparedImage; result: VisionResult }
  | { phase: "error"; image: PreparedImage | null; message: string };

const CONFIDENCE = {
  high: { label: "Strong match", tone: "bg-veg/15 text-veg" },
  medium: { label: "Likely match", tone: "bg-amber/15 text-amber" },
  low: { label: "Possible match", tone: "bg-white/10 text-ink-muted" },
} as const;

export function DishIdentifier({
  restaurantId,
  restaurantName,
}: {
  restaurantId: string;
  restaurantName: string;
}) {
  const [state, setState] = useState<State>({ phase: "idle" });
  const cameraInput = useRef<HTMLInputElement>(null);
  const uploadInput = useRef<HTMLInputElement>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const image = "image" in state ? state.image : null;

  // Release preview blobs and in-flight requests when replaced or unmounted.
  useEffect(() => {
    const url = image?.previewUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [image?.previewUrl]);
  useEffect(() => () => controllerRef.current?.abort(), []);

  async function analyse(prepared: PreparedImage) {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setState({ phase: "analysing", image: prepared });
    try {
      const result = await identifyDish({ restaurantId, imageBase64: prepared.base64, signal: controller.signal });
      if (!controller.signal.aborted) setState({ phase: "result", image: prepared, result });
    } catch (error) {
      if (controller.signal.aborted) return;
      setState({ phase: "error", image: prepared, message: describeVisionError(error) });
    }
  }

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow choosing the same file again
    if (!file) return;
    setState({ phase: "preparing" });
    try {
      await analyse(await prepareImage(file));
    } catch (error) {
      setState({
        phase: "error",
        image: null,
        message: error instanceof ImagePrepError ? error.message : "The photo couldn't be opened. Please try another one.",
      });
    }
  }

  function reset() {
    controllerRef.current?.abort();
    setState({ phase: "idle" });
  }

  const pickers = (
    <>
      <input ref={cameraInput} type="file" accept="image/*" capture="environment" onChange={onFile} className="sr-only" tabIndex={-1} aria-hidden />
      <input ref={uploadInput} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" onChange={onFile} className="sr-only" tabIndex={-1} aria-hidden />
    </>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
      {pickers}

      {/* Photo / drop zone */}
      <div className="surface relative aspect-[4/3] overflow-hidden rounded-[2rem] lg:aspect-square">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element -- local object URL preview
          <img src={image.previewUrl} alt="Your dish photo" className="absolute inset-0 size-full object-cover" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center p-8 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-gold/10 text-gold">
              {state.phase === "preparing" ? <LoaderCircle className="size-7 animate-spin" aria-hidden /> : <Camera className="size-7" aria-hidden />}
            </span>
            <p className="mt-5 font-display text-2xl text-ink">
              {state.phase === "preparing" ? "Preparing your photo…" : "Photograph a dish"}
            </p>
            <p className="mt-2 max-w-xs text-sm text-ink-faint">
              Seen something on another table, or a photo online? MenuMind will look for it on this menu.
            </p>
          </div>
        )}

        <AnimatePresence>
          {state.phase === "analysing" && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/45">
              <motion.span
                aria-hidden
                className="absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-gold/25 to-transparent"
                animate={{ top: ["-20%", "100%"] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
              />
              <span className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-black/70 px-4 py-2 text-sm text-ink backdrop-blur">
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
                Comparing with the menu…
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Actions and results */}
      <div aria-live="polite" className="flex flex-col justify-center">
        {(state.phase === "idle" || state.phase === "preparing") && (
          <div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button size="lg" onClick={() => cameraInput.current?.click()} disabled={state.phase === "preparing"}>
                <Camera className="size-4" aria-hidden />
                Take a photo
              </Button>
              <Button size="lg" variant="secondary" onClick={() => uploadInput.current?.click()} disabled={state.phase === "preparing"}>
                <ImageUp className="size-4" aria-hidden />
                Upload a photo
              </Button>
            </div>
            <ul className="mt-8 flex flex-col gap-3 text-sm text-ink-muted">
              <li className="flex gap-3">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-amber" aria-hidden />
                Only dishes on {restaurantName}&apos;s menu can be suggested. If nothing fits, MenuMind says so.
              </li>
              <li className="flex gap-3">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-amber" aria-hidden />
                Your photo is analysed by Google Gemini and isn&apos;t saved by MenuMind.
              </li>
            </ul>
          </div>
        )}

        {state.phase === "analysing" && (
          <div>
            <p className="eyebrow">Analysing</p>
            <p className="mt-3 font-display text-3xl text-ink">Looking for this on {restaurantName}&apos;s menu…</p>
            <Button variant="ghost" className="mt-6 -ml-4" onClick={reset}>
              Cancel
            </Button>
          </div>
        )}

        {state.phase === "result" && (
          <ResultView result={state.result} restaurantId={restaurantId} restaurantName={restaurantName} onRetake={reset} />
        )}

        {state.phase === "error" && (
          <div role="alert">
            <span className="grid size-12 place-items-center rounded-full bg-danger/10 text-danger">
              <CircleAlert className="size-5" aria-hidden />
            </span>
            <p className="mt-5 font-display text-3xl text-ink">That didn&apos;t work</p>
            <p className="mt-2 text-ink-muted">{state.message}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              {state.image && (
                <Button onClick={() => void analyse(state.image!)}>
                  <RotateCcw className="size-4" aria-hidden />
                  Try again
                </Button>
              )}
              <Button variant="secondary" onClick={reset}>
                Choose another photo
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ResultView({
  result,
  restaurantId,
  restaurantName,
  onRetake,
}: {
  result: VisionResult;
  restaurantId: string;
  restaurantName: string;
  onRetake: () => void;
}) {
  const retake = (
    <Button variant="secondary" onClick={onRetake}>
      <Camera className="size-4" aria-hidden />
      Try another photo
    </Button>
  );

  if (!result.match) {
    return (
      <div>
        <span className="grid size-12 place-items-center rounded-full bg-white/[0.06] text-ink-muted">
          <SearchX className="size-5" aria-hidden />
        </span>
        <p className="mt-5 font-display text-3xl text-ink">
          {result.is_food ? `Not on ${restaurantName}'s menu` : "That doesn't look like a dish"}
        </p>
        {result.observed && (
          <p className="mt-3 text-ink-muted">
            <span className="text-ink-faint">What MenuMind saw: </span>
            {result.observed}
          </p>
        )}
        {result.reason && <p className="mt-2 text-sm text-ink-faint">{result.reason}</p>}
        <div className="mt-7 flex flex-wrap gap-3">
          {retake}
          <ButtonLink href={restaurantHref(restaurantId, "/menu")} variant="ghost">
            <BookOpen className="size-4" aria-hidden />
            Browse the menu
          </ButtonLink>
        </div>
      </div>
    );
  }

  const confidence = CONFIDENCE[result.confidence ?? "low"];
  const ask = restaurantHref(
    restaurantId,
    `/chat?ask=${encodeURIComponent(`What should I know about the ${result.match.name}?`)}`,
  );

  return (
    <div>
      <div className="flex items-center gap-3">
        <p className="eyebrow">This looks like</p>
        <span className={cn("rounded-full px-2.5 py-1 text-xs font-medium", confidence.tone)}>{confidence.label}</span>
      </div>
      <div className="mt-4 max-w-sm">
        <DishCard dish={result.match} />
      </div>
      {result.observed && (
        <p className="mt-5 text-sm text-ink-muted">
          <span className="text-ink-faint">What MenuMind saw: </span>
          {result.observed}
        </p>
      )}
      {result.confidence !== "high" && (
        <p className="mt-2 text-xs text-ink-faint">
          Dishes can look alike in photos. If it matters, for example for an allergy, please check with staff.
        </p>
      )}
      {result.alternative && (
        <p className="mt-4 text-sm text-ink-muted">
          Could also be{" "}
          <Link
            href={restaurantHref(restaurantId, `/dish/${encodeURIComponent(result.alternative.dish_id)}`)}
            className="text-gold underline-offset-4 hover:underline"
          >
            {result.alternative.name}
          </Link>
          .
        </p>
      )}
      <div className="mt-7 flex flex-wrap gap-3">
        <ButtonLink href={ask}>
          <MessageCircle className="size-4" aria-hidden />
          Ask about this dish
        </ButtonLink>
        {retake}
      </div>
    </div>
  );
}
