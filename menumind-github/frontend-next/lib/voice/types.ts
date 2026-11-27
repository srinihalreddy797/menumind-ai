/**
 * Voice provider contracts.
 *
 * The MVP implements these with the browser's free Web Speech API
 * (lib/voice/webSpeech.ts). A streaming provider (e.g. a realtime voice API
 * behind the backend) can implement the same interfaces without UI changes.
 */

export type SpeechInputError =
  | "not-allowed" // microphone permission denied or insecure (non-HTTPS) origin
  | "no-speech"
  | "audio-capture" // no microphone available
  | "network" // browser recognition service unreachable
  | "unsupported"
  | "unknown";

export type SpeechInputHandlers = {
  /** Running transcript, including words not yet final. */
  onInterim: (text: string) => void;
  /** Called once with the final transcript, if anything was recognised. */
  onFinal: (text: string) => void;
  onError: (error: SpeechInputError) => void;
  /** Always called last, after onFinal/onError. */
  onEnd: () => void;
};

export interface SpeechInput {
  readonly supported: boolean;
  start(handlers: SpeechInputHandlers, options?: { lang?: string }): void;
  /** Stop listening and deliver what was heard so far. */
  stop(): void;
  /** Stop listening and discard everything. No handlers fire afterwards. */
  abort(): void;
}

export type SpeechOutputHandlers = {
  onStart: () => void;
  /** Fires on word boundaries where the browser supports it; drives the orb. */
  onBoundary: () => void;
  onEnd: () => void;
  onError: () => void;
};

export interface SpeechOutput {
  readonly supported: boolean;
  /** Call inside a user gesture (tap/click) so later async speech is allowed on iOS. */
  unlock(): void;
  speak(text: string, handlers: SpeechOutputHandlers): void;
  cancel(): void;
}
