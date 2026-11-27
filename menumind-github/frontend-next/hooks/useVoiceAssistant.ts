"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { UseChat } from "@/hooks/useChat";
import { toSpeakable } from "@/lib/voice/speakable";
import type { SpeechInput, SpeechInputError, SpeechOutput } from "@/lib/voice/types";
import { createWebSpeechInput, createWebSpeechOutput } from "@/lib/voice/webSpeech";

export type VoicePhase = "idle" | "listening" | "thinking" | "speaking";

const MUTE_KEY = "menumind:voice-muted";

const INPUT_ERRORS: Record<SpeechInputError, string> = {
  "not-allowed":
    "Microphone access is blocked. Allow it in your browser's site settings, or type instead.",
  "no-speech": "I didn't catch that. Tap the orb and try again.",
  "audio-capture": "No microphone was found. Connect one, or type instead.",
  network: "Voice recognition needs an internet connection. You can type instead.",
  unsupported: "This browser can't recognise speech. Try Chrome, Edge or Safari, or type instead.",
  unknown: "Voice input stopped unexpectedly. Tap the orb to try again.",
};

/**
 * Voice conversation on top of the text chat: listen → send through useChat →
 * speak the reply. Every voice turn is also a normal chat message, so history
 * and the on-screen transcript stay in one place.
 */
export function useVoiceAssistant(chat: UseChat, { lang = "en-IN" }: { lang?: string } = {}) {
  const [phase, setPhase] = useState<VoicePhase>("idle");
  const [transcript, setTranscript] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [support, setSupport] = useState<{ input: boolean; output: boolean } | null>(null);
  const [speakingLevel, setSpeakingLevel] = useState<number | undefined>(undefined);

  const inputRef = useRef<SpeechInput | null>(null);
  const outputRef = useRef<SpeechOutput | null>(null);
  const chatRef = useRef(chat);
  const mutedRef = useRef(false);
  const turnRef = useRef(0); // invalidates async work from cancelled turns
  chatRef.current = chat;

  useEffect(() => {
    inputRef.current = createWebSpeechInput();
    outputRef.current = createWebSpeechOutput();
    setSupport({ input: inputRef.current.supported, output: outputRef.current.supported });
    try {
      const stored = localStorage.getItem(MUTE_KEY) === "1";
      mutedRef.current = stored;
      setMuted(stored);
    } catch {
      // Storage unavailable: default to sound on.
    }
    return () => {
      inputRef.current?.abort();
      outputRef.current?.cancel();
    };
  }, []);

  // Word-boundary pulses decay smoothly so the orb "speaks" with the audio.
  const hasBoundaryPulses = speakingLevel !== undefined;
  useEffect(() => {
    if (phase !== "speaking" || !hasBoundaryPulses) return;
    const id = setInterval(() => setSpeakingLevel((v) => (v === undefined ? v : v * 0.72)), 80);
    return () => clearInterval(id);
  }, [phase, hasBoundaryPulses]);

  const speak = useCallback((reply: string, turn: number) => {
    const output = outputRef.current;
    if (mutedRef.current || !output?.supported) {
      setPhase("idle");
      return;
    }
    setSpeakingLevel(undefined);
    setPhase("speaking");
    output.speak(toSpeakable(reply), {
      onStart: () => {},
      onBoundary: () => {
        if (turnRef.current === turn) setSpeakingLevel(0.85);
      },
      onEnd: () => {
        if (turnRef.current === turn) setPhase("idle");
      },
      onError: () => {
        if (turnRef.current !== turn) return;
        setPhase("idle");
        setNotice("Audio playback isn't available here. The answer is on screen.");
      },
    });
  }, []);

  const runTurn = useCallback(
    async (text: string, turn: number) => {
      setPhase("thinking");
      const reply = await chatRef.current.send(text);
      if (turnRef.current !== turn) return;
      if (reply === null) {
        setPhase("idle");
        setNotice("I couldn't get an answer. The details are in the conversation above.");
        return;
      }
      speak(reply, turn);
    },
    [speak],
  );

  /** Start listening. Call directly from a tap/click handler (browser gesture rules). */
  const start = useCallback(() => {
    const input = inputRef.current;
    const output = outputRef.current;
    if (!input) return;
    if (!input.supported) {
      setNotice(INPUT_ERRORS.unsupported);
      return;
    }
    if (chatRef.current.pending) return; // a text question is still being answered

    const turn = ++turnRef.current;
    output?.cancel(); // barge-in: tapping while speaking interrupts the answer
    output?.unlock();
    setNotice(null);
    setTranscript("");
    setPhase("listening");

    let finalText = "";
    let error: SpeechInputError | null = null;

    input.start(
      {
        onInterim: (text) => {
          if (turnRef.current === turn) setTranscript(text);
        },
        onFinal: (text) => {
          finalText = text;
        },
        onError: (code) => {
          error = code;
        },
        onEnd: () => {
          if (turnRef.current !== turn) return;
          if (finalText) {
            setTranscript(finalText);
            void runTurn(finalText, turn);
            return;
          }
          setPhase("idle");
          setNotice(INPUT_ERRORS[error ?? "no-speech"]);
        },
      },
      { lang },
    );
  }, [lang, runTurn]);

  /** Finish listening early and send what was heard. */
  const finishListening = useCallback(() => inputRef.current?.stop(), []);

  /** Stop whatever is happening: listening, waiting for the answer, or speaking. */
  const cancel = useCallback(() => {
    turnRef.current++;
    inputRef.current?.abort();
    outputRef.current?.cancel();
    if (chatRef.current.pending) chatRef.current.stop();
    setPhase("idle");
    setTranscript("");
  }, []);

  const toggleMute = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    try {
      localStorage.setItem(MUTE_KEY, next ? "1" : "0");
    } catch {
      // Not persisted; still applies for this session.
    }
    if (next && phase === "speaking") {
      turnRef.current++;
      outputRef.current?.cancel();
      setPhase("idle");
    }
  }, [phase]);

  return {
    phase,
    transcript,
    notice,
    muted,
    support,
    speakingLevel: phase === "speaking" ? speakingLevel : undefined,
    start,
    finishListening,
    cancel,
    toggleMute,
  };
}

export type UseVoiceAssistant = ReturnType<typeof useVoiceAssistant>;
