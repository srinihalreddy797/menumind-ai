"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUp, ChevronDown, CircleAlert, Mic, RotateCcw, Square } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import { AssistantAvatar } from "@/components/chat/AssistantAvatar";
import { FollowUps } from "@/components/chat/FollowUps";
import { Steam } from "@/components/chat/Steam";
import { Markdown } from "@/components/chat/Markdown";
import { HERO_ASK_EVENT, type HeroAskDetail } from "@/components/home/HeroAsk";
import { VoiceOrb, type VoiceState } from "@/components/voice/VoiceOrb";
import { Waveform } from "@/components/voice/Waveform";
import { useChat } from "@/hooks/useChat";
import { useMicLevel } from "@/hooks/useMicLevel";
import { useVoiceAssistant } from "@/hooks/useVoiceAssistant";
import type { AssistantRestaurant } from "@/lib/data/restaurants";
import { restaurantHref } from "@/lib/navigation";
import { cn } from "@/lib/utils";

/** Cycles through questions by "typing" them, for the empty input's placeholder. */
function useTypewriter(phrases: string[], enabled: boolean) {
  const [text, setText] = useState(phrases[0] ?? "");
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!enabled || reduceMotion || phrases.length === 0) {
      setText(phrases[0] ?? "");
      return;
    }
    let phrase = 0;
    let length = 0;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;

    const tick = () => {
      const full = phrases[phrase];
      if (!deleting) {
        length++;
        setText(full.slice(0, length));
        if (length === full.length) {
          deleting = true;
          timer = setTimeout(tick, 2200);
          return;
        }
        timer = setTimeout(tick, 45);
      } else {
        length = Math.max(0, length - 2);
        setText(full.slice(0, length));
        if (length === 0) {
          deleting = false;
          phrase = (phrase + 1) % phrases.length;
          timer = setTimeout(tick, 350);
          return;
        }
        timer = setTimeout(tick, 22);
      }
    };
    timer = setTimeout(tick, 900);
    return () => clearTimeout(timer);
  }, [phrases, enabled, reduceMotion]);

  return text;
}

/**
 * The landing page's hero: a real, working MenuMind assistant for a featured
 * restaurant. Same hooks as the Ask tab, so the conversation continues there.
 */
export function LiveAsk({
  restaurants,
  examples,
  orbSize = 176,
}: {
  restaurants: AssistantRestaurant[];
  /** Questions for the chips and typewriter; defaults to the restaurant's menu-derived suggestions. */
  examples?: string[];
  orbSize?: number;
}) {
  const [restaurantId, setRestaurantId] = useState(restaurants[0]?.restaurant_id ?? "");
  const restaurant = restaurants.find((r) => r.restaurant_id === restaurantId);
  const chat = useChat(restaurantId);
  const voice = useVoiceAssistant(chat);
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const [compact, setCompact] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);
  const userAskedRef = useRef(false);

  // Smaller orb on phones so the question box stays in the first screen.
  useEffect(() => {
    const query = window.matchMedia("(max-width: 640px)");
    const update = () => setCompact(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const suggestions = useMemo(() => examples ?? restaurant?.suggestions ?? [], [examples, restaurant]);
  const placeholderText = useTypewriter(suggestions, !focused && !value);
  const mic = useMicLevel(voice.phase === "listening");

  // Latest exchange only; the full history lives in the Ask tab.
  const lastUserIndex = chat.messages.findLastIndex((m) => m.role === "user");
  const lastUser = lastUserIndex >= 0 ? chat.messages[lastUserIndex] : null;
  const lastReply = lastUser ? chat.messages.slice(lastUserIndex + 1).find((m) => m.role === "assistant") : null;
  const failed = lastUser?.status === "error" ? (chat.error?.messageId === lastUser.id ? chat.error.text : "No answer.") : null;

  const orbState: VoiceState = voice.phase !== "idle" ? voice.phase : chat.pending ? "thinking" : "idle";
  const orbLevel = voice.phase === "listening" ? mic?.level : voice.speakingLevel;
  const voiceBusy = voice.phase !== "idle";
  const disabled = !restaurant;

  // Bring a new answer into view, but only for questions asked on this visit (not restored ones).
  useEffect(() => {
    if (voice.phase === "listening") userAskedRef.current = true;
  }, [voice.phase]);
  useEffect(() => {
    if (!lastUser || !userAskedRef.current) return;
    const timer = setTimeout(() => answerRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 120);
    return () => clearTimeout(timer);
  }, [lastUser?.id, lastReply?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  function ask(text: string) {
    const question = text.trim();
    if (!question || chat.pending || voiceBusy || disabled) return;
    userAskedRef.current = true;
    void chat.send(question);
    setValue("");
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    ask(value);
  }

  // Questions handed over from the homepage hero's ask bar (components/home/HeroAsk).
  const fromHero = useRef<(detail: HeroAskDetail) => void>(() => {});
  fromHero.current = (detail) => {
    if (detail.voice) return voice.support?.input ? voice.start() : inputRef.current?.focus();
    if (detail.text) ask(detail.text);
    else inputRef.current?.focus({ preventScroll: true });
  };
  useEffect(() => {
    const onAsk = (event: Event) => fromHero.current((event as CustomEvent<HeroAskDetail>).detail ?? {});
    window.addEventListener(HERO_ASK_EVENT, onAsk);
    return () => window.removeEventListener(HERO_ASK_EVENT, onAsk);
  }, []);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center">
      <button
        type="button"
        onClick={() => (voiceBusy ? voice.cancel() : voice.support?.input ? voice.start() : inputRef.current?.focus())}
        disabled={disabled}
        aria-label={voiceBusy ? "Stop the voice assistant" : "Ask by voice"}
        className="rounded-full transition-transform active:scale-95 disabled:cursor-default"
      >
        <VoiceOrb state={orbState} level={orbLevel} size={compact ? Math.min(120, orbSize) : orbSize} />
      </button>
      <Waveform
        active={voice.phase === "speaking" || (voice.phase === "listening" && !mic)}
        levels={voice.phase === "listening" ? mic?.bars : undefined}
        className="-mt-2 h-8 w-full max-w-[14rem]"
      />

      {/* Ask box */}
      <form onSubmit={onSubmit} className="mt-6 w-full">
        <label htmlFor="live-ask" className="sr-only">
          Ask {restaurant?.restaurant_name ?? "MenuMind"} a question about the menu
        </label>
        <div className="glass flex items-center gap-2 rounded-full !bg-surface-2/85 p-2 pl-6 transition-shadow focus-within:shadow-[0_0_0_1.5px_rgba(233,204,149,0.55),0_30px_80px_-30px_rgba(0,0,0,0.9)]">
          <input
            id="live-ask"
            ref={inputRef}
            value={voice.phase === "listening" ? voice.transcript : value}
            readOnly={voiceBusy}
            onChange={(e) => setValue(e.target.value.slice(0, 300))}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            disabled={disabled}
            placeholder={
              disabled
                ? "The assistant is unavailable right now"
                : voice.phase === "listening"
                  ? "Listening… ask your question"
                  : `“${placeholderText}”`
            }
            autoComplete="off"
            className="h-12 min-w-0 flex-1 bg-transparent text-base text-ink placeholder:italic placeholder:text-ink-faint focus:outline-none sm:text-lg"
          />
          {voiceBusy || chat.pending ? (
            <button
              type="button"
              onClick={() => (voice.phase === "listening" ? voice.finishListening() : voiceBusy ? voice.cancel() : chat.stop())}
              aria-label={voice.phase === "listening" ? "Done speaking" : "Stop"}
              className="grid size-12 shrink-0 place-items-center rounded-full bg-white/10 text-ink transition-colors hover:bg-white/15"
            >
              {voice.phase === "listening" ? <ArrowUp className="size-5" aria-hidden /> : <Square className="size-4 fill-current" aria-hidden />}
            </button>
          ) : value.trim() ? (
            <button
              type="submit"
              aria-label="Ask"
              className="grid size-12 shrink-0 place-items-center rounded-full bg-gold text-bg transition-colors hover:bg-gold-soft"
            >
              <ArrowUp className="size-5" aria-hidden />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => voice.start()}
              disabled={disabled || voice.support?.input === false}
              aria-label="Ask by voice"
              title={voice.support?.input === false ? "Voice needs Chrome, Edge or Safari" : "Ask by voice"}
              className="grid size-12 shrink-0 place-items-center rounded-full bg-gold text-bg transition-colors hover:bg-gold-soft disabled:bg-white/[0.06] disabled:text-ink-faint"
            >
              <Mic className="size-5" aria-hidden />
            </button>
          )}
        </div>
      </form>

      {/* Restaurant + suggestions */}
      <div className="mt-4 flex w-full flex-wrap items-center justify-center gap-2">
        {restaurants.length === 1 && restaurant && (
          <span className="rounded-full bg-wine/40 px-4 py-2 text-xs text-gold-soft">Asking {restaurant.restaurant_name}</span>
        )}
        {restaurants.length > 1 && (
          <label className="relative flex items-center rounded-full bg-wine/40 text-xs text-gold-soft">
            <span className="sr-only">Restaurant to ask</span>
            <select
              value={restaurantId}
              onChange={(e) => {
                voice.cancel();
                setRestaurantId(e.target.value);
              }}
              className="cursor-pointer appearance-none rounded-full bg-transparent py-2 pl-4 pr-8 focus:outline-none [&>option]:bg-white"
            >
              {restaurants.map((r) => (
                <option key={r.restaurant_id} value={r.restaurant_id}>
                  Asking {r.restaurant_name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 size-3.5" aria-hidden />
          </label>
        )}
        {suggestions.slice(0, 3).map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => ask(q)}
            disabled={chat.pending || voiceBusy}
            className="rounded-full bg-white/[0.05] px-4 py-2 text-xs text-ink-muted transition-colors hover:bg-white/10 hover:text-ink disabled:opacity-40"
          >
            {q}
          </button>
        ))}
      </div>

      {voice.notice && voice.phase === "idle" && (
        <p role="status" className="mt-3 text-center text-xs text-amber">
          {voice.notice}
        </p>
      )}

      {/* Latest answer */}
      <AnimatePresence mode="wait">
        {lastUser && (
          <motion.div
            key={lastUser.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            ref={answerRef}
            className="glass mt-6 w-full scroll-mb-8 rounded-[1.75rem] !bg-surface/80 p-5 text-left sm:p-6"
            aria-live="polite"
          >
            <p className="text-sm text-ink-faint">
              <span className="sr-only">You asked: </span>“{lastUser.content}”
            </p>
            <div className="mt-4 flex gap-3">
              <AssistantAvatar className="mt-0.5 size-7" />
              <div className="relative min-w-0 flex-1">
                {chat.pending && !lastReply ? (
                  <p className="flex items-end gap-2 pt-1 text-sm text-ink-muted">
                    <Steam className="h-5 w-4 shrink-0" />
                    Checking {restaurant?.restaurant_name}&apos;s menu…
                  </p>
                ) : failed ? (
                  <p role="alert" className="flex items-start gap-2 pt-1 text-sm text-ink">
                    <CircleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
                    <span>
                      {failed}{" "}
                      <button type="button" onClick={() => void chat.retry(lastUser.id)} className="inline-flex items-center gap-1 text-gold hover:underline">
                        <RotateCcw className="size-3" aria-hidden />
                        Retry
                      </button>
                    </span>
                  </p>
                ) : lastReply ? (
                  <>
                    {/* Scrolls when long, so the hover photo previews are left to the full chat. */}
                    <div className="answer-reveal max-h-64 overflow-y-auto pr-1 [&_.mention-preview]:hidden [&_li]:text-sm [&_p]:text-sm">
                      <Markdown source={lastReply.content} dishes={restaurant?.dishes} />
                    </div>
                    {!chat.pending && (
                      <FollowUps
                        key={lastReply.id}
                        question={lastUser.content}
                        answer={lastReply.content}
                        dishes={restaurant?.dishes ?? []}
                        onPick={ask}
                        disabled={voiceBusy}
                        className="mt-4"
                      />
                    )}
                  </>
                ) : (
                  <p className="pt-1 text-sm text-ink-muted">Stopped.</p>
                )}
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <Link
                href={restaurantHref(restaurantId, "/chat")}
                className="inline-flex items-center gap-1.5 text-sm text-gold underline-offset-4 hover:underline"
              >
                Continue in full chat
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Same layout while restaurants load (or when the backend is unreachable). */
export function LiveAskPlaceholder({ offline = false }: { offline?: boolean }) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center" aria-busy={!offline}>
      <VoiceOrb state="idle" size={176} />
      <div className="h-8" />
      <div className={cn("glass mt-6 flex h-16 w-full items-center rounded-full !bg-surface-2/85 px-6 text-ink-faint", !offline && "animate-pulse")}>
        {offline ? "The assistant is waking up or unavailable. Try again in a minute." : "Preparing the menu…"}
      </div>
    </div>
  );
}
