"use client";

import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { ChatEmptyState } from "@/components/chat/ChatEmptyState";
import { Composer } from "@/components/chat/Composer";
import { FollowUps } from "@/components/chat/FollowUps";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { ThinkingIndicator } from "@/components/chat/ThinkingIndicator";
import { StormbreakerCompanion } from "@/components/companion/StormbreakerCompanion";
import { Container } from "@/components/ui/Container";
import { VoicePanel } from "@/components/voice/VoicePanel";
import { useChat } from "@/hooks/useChat";
import { useVoiceAssistant } from "@/hooks/useVoiceAssistant";
import type { DishRef } from "@/lib/chat/dishMentions";

export function ChatView({
  restaurantId,
  restaurantName,
  suggestions,
  initialDraft = "",
  dishes = [],
}: {
  restaurantId: string;
  restaurantName: string;
  suggestions: string[];
  initialDraft?: string;
  /** This menu, so answers can link dish names and suggest follow-ups. */
  dishes?: DishRef[];
}) {
  const chat = useChat(restaurantId);
  const voice = useVoiceAssistant(chat);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  // Must run inside the click handler: browsers only allow mic + speech after a user gesture.
  function openVoice() {
    setVoiceOpen(true);
    voice.start();
  }

  function closeVoice() {
    voice.cancel();
    setVoiceOpen(false);
  }
  const firstScroll = useRef(true);
  const hasMessages = chat.messages.length > 0;
  const lastMessage = chat.messages.at(-1);
  const lastQuestion = lastMessage?.role === "assistant" ? chat.messages.findLast((m) => m.role === "user") : undefined;
  // The companion pulses once per new answer: keyed on the latest assistant message.
  const lastAnswerId = chat.hydrated ? (chat.messages.findLast((m) => m.role === "assistant")?.id ?? null) : null;

  // Keep the newest message in view; jump (not glide) when restoring a saved conversation.
  useEffect(() => {
    if (!chat.hydrated || !hasMessages) return;
    endRef.current?.scrollIntoView({ block: "end", behavior: firstScroll.current ? "auto" : "smooth" });
    firstScroll.current = false;
  }, [chat.hydrated, chat.messages.length, chat.pending, hasMessages]);

  return (
    <main id="main" className="relative flex min-h-[calc(100svh-4rem)] flex-col">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[28rem] w-[50rem] -translate-x-1/2 rounded-full bg-champagne/30 blur-[140px]"
      />

      {/* Decorative companion in the free margin beside the chat column; wide screens only, so it
          never overlaps messages, the input or the voice controls. Renders nothing without its .riv file. */}
      <StormbreakerCompanion
        listening={voice.phase === "listening"}
        responseKey={lastAnswerId}
        media="(min-width: 1280px)"
        className="fixed right-6 top-1/2 z-20 -mt-[6.5rem] hidden size-52 xl:block 2xl:right-[6vw] 2xl:-mt-32 2xl:size-64"
      />

      <Container className="flex max-w-3xl flex-1 flex-col pb-8 pt-6">
        {!chat.hydrated ? (
          <div className="flex flex-col gap-4 pt-10" aria-hidden>
            <div className="skeleton ml-auto h-12 w-2/3 rounded-3xl" />
            <div className="skeleton h-24 w-4/5 rounded-3xl" />
          </div>
        ) : !hasMessages ? (
          <ChatEmptyState restaurantName={restaurantName} suggestions={suggestions} onPick={chat.send} />
        ) : (
          <>
            <div className="mb-6 flex items-center justify-between gap-4">
              <h1 className="font-display text-2xl text-ink">Ask MenuMind</h1>
              <button
                type="button"
                onClick={chat.reset}
                className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-ink-muted transition-colors hover:bg-ink/5 hover:text-ink"
              >
                <RotateCcw className="size-3.5" aria-hidden />
                New conversation
              </button>
            </div>

            <ol role="log" aria-live="polite" aria-label="Conversation" className="flex flex-col gap-7">
              {chat.messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  errorText={chat.error?.messageId === message.id ? chat.error.text : undefined}
                  onRetry={() => void chat.retry(message.id)}
                  retryDisabled={chat.pending}
                  dishes={dishes}
                />
              ))}
              <AnimatePresence>{chat.pending && <ThinkingIndicator key="thinking" />}</AnimatePresence>
            </ol>
            {!chat.pending && lastMessage && lastQuestion && (
              <FollowUps
                key={lastMessage.id}
                question={lastQuestion.content}
                answer={lastMessage.content}
                dishes={dishes}
                onPick={(q) => void chat.send(q)}
                className="mt-5 pl-11"
              />
            )}
          </>
        )}
        <div ref={endRef} className="h-px" />
      </Container>

      {/* Sits above the mobile tab bar; flush to the bottom on desktop. */}
      <div className="sticky bottom-24 z-30 md:bottom-0">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 -bottom-24 -top-10 bg-gradient-to-t from-bg via-bg/95 to-transparent md:bottom-0"
        />
        <Container className="relative max-w-3xl md:pb-6">
          <AnimatePresence mode="wait" initial={false}>
            {voiceOpen ? (
              <VoicePanel key="voice" voice={voice} onClose={closeVoice} />
            ) : (
              <motion.div key="text" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <Composer
                  onSend={(text) => void chat.send(text)}
                  onStop={chat.stop}
                  pending={chat.pending}
                  maxLength={chat.maxLength}
                  restaurantName={restaurantName}
                  autoFocus
                  initialValue={initialDraft}
                  onStartVoice={openVoice}
                  voiceAvailable={voice.support ? voice.support.input : null}
                />
              </motion.div>
            )}
          </AnimatePresence>
          <p className="mt-2.5 hidden text-center text-[11px] text-ink-faint md:block">
            Answers use this restaurant&apos;s menu data. Please confirm severe allergies with staff.
          </p>
        </Container>
      </div>
    </main>
  );
}
