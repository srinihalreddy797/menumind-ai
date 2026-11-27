import type {
  SpeechInput,
  SpeechInputError,
  SpeechOutput,
} from "@/lib/voice/types";

/** Browser Web Speech API implementations: free, no API keys, no backend involvement. */

// Minimal typings: the DOM lib doesn't ship SpeechRecognition types.
type RecognitionAlternative = { transcript: string };
type RecognitionResult = { isFinal: boolean; 0: RecognitionAlternative };
type RecognitionEvent = { resultIndex: number; results: ArrayLike<RecognitionResult> };
type RecognitionErrorEvent = { error: string };

interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function mapError(code: string): SpeechInputError {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "not-allowed";
    case "no-speech":
      return "no-speech";
    case "audio-capture":
      return "audio-capture";
    case "network":
      return "network";
    default:
      return "unknown";
  }
}

export function createWebSpeechInput(): SpeechInput {
  let active: Recognition | null = null;

  return {
    get supported() {
      return recognitionCtor() !== null;
    },

    start(handlers, { lang = "en-IN" } = {}) {
      const Ctor = recognitionCtor();
      if (!Ctor) {
        handlers.onError("unsupported");
        handlers.onEnd();
        return;
      }

      this.abort();
      const recognition = new Ctor();
      active = recognition;
      recognition.lang = lang;
      recognition.interimResults = true;
      recognition.continuous = false; // ends automatically after a pause
      recognition.maxAlternatives = 1;

      let finalText = "";
      let failed = false;

      recognition.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) finalText += result[0].transcript;
          else interim += result[0].transcript;
        }
        handlers.onInterim(`${finalText} ${interim}`.replace(/\s+/g, " ").trim());
      };

      recognition.onerror = (event) => {
        if (event.error === "aborted") return;
        failed = true;
        handlers.onError(mapError(event.error));
      };

      recognition.onend = () => {
        if (active === recognition) active = null;
        const text = finalText.replace(/\s+/g, " ").trim();
        if (text && !failed) handlers.onFinal(text);
        handlers.onEnd();
      };

      try {
        recognition.start();
      } catch {
        active = null;
        handlers.onError("unknown");
        handlers.onEnd();
      }
    },

    stop() {
      active?.stop();
    },

    abort() {
      if (!active) return;
      const recognition = active;
      active = null;
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      recognition.abort();
    },
  };
}

/** Splits text into sentence-sized chunks: Chrome cuts off single utterances after ~15s. */
function chunkText(text: string, maxLength = 220): string[] {
  const sentences = text.match(/[^.!?]+[.!?]*\s*/g) ?? [text];
  const chunks: string[] = [];
  let current = "";
  for (const sentence of sentences) {
    if ((current + sentence).length > maxLength && current) {
      chunks.push(current.trim());
      current = "";
    }
    current += sentence;
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

const PREFERRED_LANGS = ["en-IN", "en-GB", "en-US"];
const QUALITY_HINT = /natural|neural|online|google|premium|enhanced/i;

function pickVoice(synth: SpeechSynthesis): SpeechSynthesisVoice | null {
  const voices = synth.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
  if (!voices.length) return null;
  for (const lang of PREFERRED_LANGS) {
    const matches = voices.filter((v) => v.lang.replace("_", "-").toLowerCase() === lang.toLowerCase());
    const best = matches.find((v) => QUALITY_HINT.test(v.name)) ?? matches[0];
    if (best) return best;
  }
  return voices.find((v) => QUALITY_HINT.test(v.name)) ?? voices[0];
}

export function createWebSpeechOutput(): SpeechOutput {
  const synth = () =>
    typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;

  let voice: SpeechSynthesisVoice | null = null;
  let token = 0;

  // Voices load asynchronously in Chromium; re-pick when the list changes.
  synth()?.addEventListener?.("voiceschanged", () => {
    voice = null;
  });

  return {
    get supported() {
      return synth() !== null;
    },

    unlock() {
      const s = synth();
      if (!s) return;
      const primer = new SpeechSynthesisUtterance(" ");
      primer.volume = 0;
      s.speak(primer);
    },

    speak(text, handlers) {
      const s = synth();
      if (!s) {
        handlers.onError();
        return;
      }

      s.cancel();
      const myToken = ++token;
      const chunks = chunkText(text);
      voice ??= pickVoice(s);

      let started = false;
      let index = 0;

      // Some environments accept speak() but never produce audio; don't hang in "speaking".
      const watchdog = setTimeout(() => {
        if (myToken === token && !started) {
          token++;
          s.cancel();
          handlers.onError();
        }
      }, 5000);

      const next = () => {
        if (myToken !== token) return;
        if (index >= chunks.length) {
          clearTimeout(watchdog);
          handlers.onEnd();
          return;
        }
        const utterance = new SpeechSynthesisUtterance(chunks[index++]);
        if (voice) {
          utterance.voice = voice;
          utterance.lang = voice.lang;
        } else {
          utterance.lang = "en-IN";
        }
        utterance.rate = 1.03;
        utterance.onstart = () => {
          if (myToken === token && !started) {
            started = true;
            handlers.onStart();
          }
        };
        utterance.onboundary = () => {
          if (myToken === token) handlers.onBoundary();
        };
        utterance.onend = next;
        utterance.onerror = (event) => {
          if (myToken !== token || event.error === "interrupted" || event.error === "canceled") return;
          clearTimeout(watchdog);
          token++;
          handlers.onError();
        };
        s.speak(utterance);
      };

      next();
    },

    cancel() {
      token++;
      synth()?.cancel();
    },
  };
}
