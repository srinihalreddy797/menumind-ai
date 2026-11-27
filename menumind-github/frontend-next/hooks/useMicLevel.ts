"use client";

import { useEffect, useState } from "react";

const BARS = 28;
const FRAME_MS = 60;

export type MicLevels = { level: number; bars: number[] };

/**
 * Live microphone levels from a Web Audio analyser, for the waveform and orb.
 *
 * Enabled only on desktop-class devices: on several mobile browsers a second
 * microphone stream interferes with speech recognition. Returns null when
 * inactive or unavailable, so the UI falls back to a state animation.
 */
export function useMicLevel(active: boolean): MicLevels | null {
  const [levels, setLevels] = useState<MicLevels | null>(null);

  useEffect(() => {
    if (!active) {
      setLevels(null);
      return;
    }
    if (
      typeof window === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      !window.matchMedia("(pointer: fine)").matches
    ) {
      return;
    }

    let cancelled = false;
    let stream: MediaStream | null = null;
    let context: AudioContext | null = null;
    let frame = 0;
    let lastPaint = 0;

    navigator.mediaDevices
      .getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        context = new AudioContext();
        const analyser = context.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.7;
        context.createMediaStreamSource(s).connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        // Voice energy sits in the lower bins; spread them over the bars.
        const usable = Math.floor(data.length * 0.6);

        const tick = (now: number) => {
          frame = requestAnimationFrame(tick);
          if (now - lastPaint < FRAME_MS) return;
          lastPaint = now;
          analyser.getByteFrequencyData(data);
          const bars = Array.from({ length: BARS }, (_, i) => {
            // Mirror around the centre so the waveform is symmetric.
            const distance = Math.abs(i - (BARS - 1) / 2) / (BARS / 2);
            const bin = Math.floor(distance * usable);
            return Math.min(1, data[bin] / 200);
          });
          const level = bars.reduce((sum, v) => sum + v, 0) / BARS;
          setLevels({ level: Math.min(1, level * 1.6), bars });
        };
        frame = requestAnimationFrame(tick);
      })
      .catch(() => {
        // Permission denied or no device: speech recognition reports the real error.
      });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
      void context?.close();
      setLevels(null);
    };
  }, [active]);

  return levels;
}
