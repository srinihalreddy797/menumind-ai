"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Camera, CameraOff, LoaderCircle, ScanLine } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/Button";
import { ApiError } from "@/lib/api/client";
import { getRestaurant } from "@/lib/api/restaurants";
import { restaurantHref } from "@/lib/navigation";
import { parseScanTarget } from "@/lib/qr";
import { cn } from "@/lib/utils";

type Status = "idle" | "starting" | "scanning" | "checking" | "error";

type Detector = (source: HTMLVideoElement) => Promise<string | null>;

const SCAN_INTERVAL_MS = 160;
const MAX_DECODE_SIZE = 640;

/** Shape of the (not yet in TS's DOM lib) BarcodeDetector API. */
type NativeDetectorCtor = {
  new (options: { formats: string[] }): {
    detect(source: CanvasImageSource): Promise<Array<{ rawValue: string }>>;
  };
  getSupportedFormats?: () => Promise<string[]>;
};

/** Native BarcodeDetector where the platform has it (Android, macOS); jsQR everywhere else. */
async function createDetector(canvas: HTMLCanvasElement): Promise<{ detect: Detector; engine: string }> {
  const Native = (globalThis as { BarcodeDetector?: NativeDetectorCtor }).BarcodeDetector;

  if (Native?.getSupportedFormats) {
    try {
      if ((await Native.getSupportedFormats()).includes("qr_code")) {
        const detector = new Native({ formats: ["qr_code"] });
        return {
          engine: "native",
          detect: async (video) => (await detector.detect(video))[0]?.rawValue ?? null,
        };
      }
    } catch {
      // Fall through to jsQR.
    }
  }

  const { default: jsQR } = await import("jsqr");
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  return {
    engine: "jsqr",
    detect: async (video) => {
      const scale = Math.min(1, MAX_DECODE_SIZE / Math.max(video.videoWidth, video.videoHeight));
      const width = Math.round(video.videoWidth * scale);
      const height = Math.round(video.videoHeight * scale);
      if (!width || !height) return null;
      canvas.width = width;
      canvas.height = height;
      context.drawImage(video, 0, 0, width, height);
      const image = context.getImageData(0, 0, width, height);
      return jsQR(image.data, width, height, { inversionAttempts: "dontInvert" })?.data ?? null;
    },
  };
}

function cameraErrorMessage(error: unknown): string {
  const name = (error as { name?: string })?.name;
  if (!window.isSecureContext) return "The camera needs a secure (HTTPS) connection. Type the table code instead.";
  if (name === "NotAllowedError" || name === "SecurityError")
    return "Camera access was blocked. Allow it in your browser's site settings, or type the code instead.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "No camera was found on this device.";
  if (name === "NotReadableError") return "The camera is being used by another app.";
  return "The camera couldn't start. You can type the table code instead.";
}

export function QrScanner() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastRejectedRef = useRef<string | null>(null);

  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  /** Validates a decoded QR value; keeps scanning if it isn't a MenuMind restaurant. */
  const handleCode = useCallback(
    async (raw: string): Promise<boolean> => {
      if (raw === lastRejectedRef.current) return false;
      const target = parseScanTarget(raw);
      if (!target) {
        lastRejectedRef.current = raw;
        setHint("That QR code isn't a MenuMind table code.");
        return false;
      }

      setStatus("checking");
      try {
        const restaurant = await getRestaurant(target.restaurantId);
        stopCamera();
        const table = target.table ? `?table=${encodeURIComponent(target.table)}` : "";
        router.push(`${restaurantHref(restaurant.restaurant_id)}${table}`);
        return true;
      } catch (error) {
        lastRejectedRef.current = raw;
        if (error instanceof ApiError && error.isUnreachable) {
          setHint("Can't reach MenuMind right now. Check your connection.");
        } else {
          setHint("This code is for a restaurant MenuMind doesn't know.");
        }
        setStatus("scanning");
        return false;
      }
    },
    [router, stopCamera],
  );

  const start = useCallback(async () => {
    setMessage(null);
    setHint(null);
    lastRejectedRef.current = null;

    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("error");
      setMessage(cameraErrorMessage(new Error("unavailable")));
      return;
    }

    setStatus("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();

      const { detect } = await createDetector(canvasRef.current!);
      setStatus("scanning");

      const loop = async () => {
        if (!streamRef.current) return;
        let found = false;
        try {
          const value = video.readyState >= 2 ? await detect(video) : null;
          if (value) found = await handleCode(value);
        } catch {
          // A single bad frame is fine; keep going.
        }
        if (!found && streamRef.current) timerRef.current = setTimeout(loop, SCAN_INTERVAL_MS);
      };
      void loop();
    } catch (error) {
      stopCamera();
      setStatus("error");
      setMessage(cameraErrorMessage(error));
    }
  }, [handleCode, stopCamera]);

  const live = status === "scanning" || status === "checking" || status === "starting";

  return (
    <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-[2rem] bg-surface/70">
      <video
        ref={videoRef}
        muted
        playsInline
        aria-label="Camera preview"
        className={cn("absolute inset-0 size-full object-cover transition-opacity duration-500", live ? "opacity-100" : "opacity-0")}
      />
      <canvas ref={canvasRef} className="hidden" />
      {live && <div aria-hidden className="absolute inset-0 bg-black/25" />}

      {/* Viewfinder corners */}
      {[
        "left-6 top-6 border-l-2 border-t-2 rounded-tl-2xl",
        "right-6 top-6 border-r-2 border-t-2 rounded-tr-2xl",
        "bottom-6 left-6 border-b-2 border-l-2 rounded-bl-2xl",
        "bottom-6 right-6 border-b-2 border-r-2 rounded-br-2xl",
      ].map((corner) => (
        <span
          key={corner}
          aria-hidden
          className={cn("absolute size-12 transition-colors", live ? "border-gold" : "border-gold/50", corner)}
        />
      ))}

      {status === "scanning" && (
        <motion.span
          aria-hidden
          className="absolute inset-x-10 h-px bg-gradient-to-r from-transparent via-gold to-transparent shadow-[0_0_12px_rgba(233,204,149,0.8)]"
          initial={{ top: "18%" }}
          animate={{ top: ["18%", "82%", "18%"] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        />
      )}

      <div className="absolute inset-0 flex flex-col items-center justify-center p-10 text-center" aria-live="polite">
        {status === "idle" && (
          <>
            <span className="grid size-14 place-items-center rounded-full bg-gold/10 text-gold">
              <ScanLine className="size-6" aria-hidden />
            </span>
            <p className="mt-5 font-display text-2xl text-ink">Scan the code on your table</p>
            <p className="mt-2 text-sm text-ink-faint">The camera is only used while you scan.</p>
            <Button className="mt-6" onClick={() => void start()}>
              <Camera className="size-4" aria-hidden />
              Start camera
            </Button>
          </>
        )}

        {status === "starting" && <LoaderCircle className="size-6 animate-spin text-gold" aria-label="Starting camera" />}

        {status === "checking" && (
          <span className="flex items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-sm text-ink backdrop-blur">
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
            Opening the menu…
          </span>
        )}

        {status === "error" && (
          <>
            <span className="grid size-14 place-items-center rounded-full bg-white/[0.05] text-ink-muted">
              <CameraOff className="size-6" aria-hidden />
            </span>
            <p role="alert" className="mt-5 text-sm leading-relaxed text-ink-muted">
              {message}
            </p>
            <Button variant="secondary" className="mt-5" onClick={() => void start()}>
              Try again
            </Button>
          </>
        )}
      </div>

      <AnimatePresence>
        {status === "scanning" && hint && (
          <motion.p
            role="status"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute inset-x-6 bottom-6 rounded-2xl bg-black/70 px-4 py-3 text-center text-xs text-ink backdrop-blur"
          >
            {hint}
          </motion.p>
        )}
      </AnimatePresence>

      {live && (
        <button
          type="button"
          onClick={() => {
            stopCamera();
            setStatus("idle");
          }}
          className="absolute right-4 top-4 rounded-full bg-black/50 px-3 py-1.5 text-xs text-ink backdrop-blur hover:bg-black/70"
        >
          Stop camera
        </button>
      )}
    </div>
  );
}
