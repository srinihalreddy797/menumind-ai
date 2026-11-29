"use client";

import { motion } from "framer-motion";
import { CircleAlert, RotateCcw } from "lucide-react";

import { AssistantAvatar } from "@/components/chat/AssistantAvatar";
import { Markdown } from "@/components/chat/Markdown";
import type { DishRef } from "@/lib/chat/dishMentions";
import type { ChatMessage } from "@/lib/types";
import { cn } from "@/lib/utils";

export function MessageBubble({
  message,
  errorText,
  onRetry,
  retryDisabled,
  dishes,
}: {
  message: ChatMessage;
  errorText?: string;
  onRetry?: () => void;
  retryDisabled?: boolean;
  dishes?: DishRef[];
}) {
  const isUser = message.role === "user";
  const failed = isUser && (message.status === "error" || message.status === "cancelled");

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className={cn("flex gap-3", isUser ? "flex-col items-end" : "items-start")}
    >
      {isUser ? (
        <>
          <div
            className={cn(
              "max-w-[85%] whitespace-pre-wrap break-words rounded-3xl rounded-br-lg px-5 py-3 text-[15px] leading-relaxed sm:max-w-[75%]",
              failed ? "bg-ink/[0.04] text-ink-muted" : "bg-gold/[0.12] text-ink",
            )}
          >
            <span className="sr-only">You said: </span>
            {message.content}
          </div>
          {failed && (
            <div className="flex items-center gap-3 pr-1 text-xs" role={message.status === "error" ? "alert" : undefined}>
              <span className={cn("flex items-center gap-1.5", message.status === "error" ? "text-danger" : "text-ink-faint")}>
                {message.status === "error" && <CircleAlert className="size-3.5" aria-hidden />}
                {message.status === "error" ? (errorText ?? "Not answered.") : "Stopped"}
              </span>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  disabled={retryDisabled}
                  className="flex items-center gap-1 rounded-full px-2 py-1 font-medium text-gold transition-colors hover:bg-gold/10 disabled:opacity-40"
                >
                  <RotateCcw className="size-3" aria-hidden />
                  Retry
                </button>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          <AssistantAvatar className="mt-0.5" />
          <div className="answer-reveal min-w-0 max-w-[92%] flex-1 pt-1 sm:max-w-[85%]">
            <span className="sr-only">MenuMind said: </span>
            <Markdown source={message.content} dishes={dishes} />
          </div>
        </>
      )}
    </motion.li>
  );
}
