"use client";

import { ArrowUp, Mic, Square } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import { cn } from "@/lib/utils";

export function Composer({
  onSend,
  onStop,
  pending,
  maxLength,
  restaurantName,
  autoFocus,
  onStartVoice,
  voiceAvailable,
  initialValue = "",
}: {
  initialValue?: string;
  onSend: (text: string) => void;
  onStop: () => void;
  pending: boolean;
  maxLength: number;
  restaurantName: string;
  autoFocus?: boolean;
  onStartVoice?: () => void;
  /** null until the browser has been checked; false shows a disabled mic with an explanation. */
  voiceAvailable?: boolean | null;
}) {
  const [value, setValue] = useState(initialValue);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const trimmed = value.trim();
  const nearLimit = value.length > maxLength * 0.85;

  // Grow with content up to ~6 lines.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }, [value]);

  useEffect(() => {
    if (autoFocus && window.matchMedia("(pointer: fine)").matches) textareaRef.current?.focus();
  }, [autoFocus]);

  function submit(event?: FormEvent) {
    event?.preventDefault();
    if (!trimmed || pending) return;
    onSend(trimmed);
    setValue("");
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <form
      onSubmit={submit}
      className="glass flex items-end gap-2 rounded-[1.75rem] !bg-surface-2/90 p-2 pl-5 transition-shadow focus-within:shadow-[0_0_0_1.5px_rgba(233,204,149,0.5),0_24px_64px_-32px_rgba(0,0,0,0.85)]"
    >
      <label htmlFor="chat-input" className="sr-only">
        Ask MenuMind about {restaurantName}&apos;s menu
      </label>
      <textarea
        id="chat-input"
        ref={textareaRef}
        rows={1}
        value={value}
        maxLength={maxLength}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Ask about any dish…"
        aria-describedby={nearLimit ? "chat-input-count" : undefined}
        className="max-h-42 min-h-[2.75rem] flex-1 resize-none bg-transparent py-2.5 text-[15px] leading-relaxed text-ink placeholder:text-ink-faint focus:outline-none"
      />
      {nearLimit && (
        <span id="chat-input-count" className="self-center text-xs tabular-nums text-ink-faint">
          {value.length}/{maxLength}
        </span>
      )}
      {onStartVoice && voiceAvailable !== null && voiceAvailable !== undefined && !trimmed && !pending && (
        <button
          type="button"
          onClick={onStartVoice}
          disabled={!voiceAvailable}
          aria-label={voiceAvailable ? "Ask by voice" : "Voice input isn't supported in this browser"}
          title={voiceAvailable ? "Ask by voice" : "Voice input needs Chrome, Edge or Safari"}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-gold text-bg transition-colors hover:bg-gold-soft disabled:bg-white/[0.06] disabled:text-ink-faint"
        >
          <Mic className="size-5" aria-hidden />
        </button>
      )}
      {pending ? (
        <button
          type="button"
          onClick={onStop}
          aria-label="Stop waiting for the answer"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 text-ink transition-colors hover:bg-white/15"
        >
          <Square className="size-3.5 fill-current" aria-hidden />
        </button>
      ) : (trimmed || !onStartVoice || voiceAvailable === null || voiceAvailable === undefined) && (
        <button
          type="submit"
          disabled={!trimmed}
          aria-label="Send message"
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-full transition-all duration-300",
            trimmed ? "bg-gold text-bg hover:bg-gold-soft" : "bg-white/[0.06] text-ink-faint",
          )}
        >
          <ArrowUp className="size-5" aria-hidden />
        </button>
      )}
    </form>
  );
}
