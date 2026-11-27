"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { describeChatError, sendChatMessage } from "@/lib/api/chat";
import type { ChatHistoryItem, ChatMessage } from "@/lib/types";

/** The backend uses the last 8; send a little more so its own trimming decides. */
const HISTORY_LIMIT = 12;
const MAX_MESSAGE_LENGTH = 1000;

function createId() {
  // crypto.randomUUID is unavailable on plain-HTTP LAN origins (phone testing), so fall back.
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function storageKey(restaurantId: string) {
  return `menumind:chat:${restaurantId}`;
}

function loadMessages(restaurantId: string): ChatMessage[] {
  try {
    const raw = sessionStorage.getItem(storageKey(restaurantId));
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed)
      ? parsed.filter(
          (m): m is ChatMessage =>
            typeof m?.id === "string" &&
            (m.role === "user" || m.role === "assistant") &&
            typeof m.content === "string",
        )
      : [];
  } catch {
    return [];
  }
}

function saveMessages(restaurantId: string, messages: ChatMessage[]) {
  try {
    sessionStorage.setItem(storageKey(restaurantId), JSON.stringify(messages));
  } catch {
    // Storage can be unavailable (private mode, quota). The chat still works in memory.
  }
}

/** Only turns that completed successfully are context the backend should see. */
function toHistory(messages: ChatMessage[]): ChatHistoryItem[] {
  const completed: ChatHistoryItem[] = [];
  for (let i = 0; i < messages.length; i++) {
    const m = messages[i];
    if (m.role === "user" && m.status !== "sent") continue;
    completed.push({ role: m.role, content: m.content });
  }
  return completed.slice(-HISTORY_LIMIT);
}

export type UseChat = ReturnType<typeof useChat>;

/**
 * Conversation state for one restaurant. UI-agnostic so the voice assistant
 * (Phase 4) can drive the same conversation: `send` resolves with the reply text.
 */
export function useChat(restaurantId: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{ messageId: string; text: string } | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const messagesRef = useRef<ChatMessage[]>([]);

  const commit = useCallback(
    (next: ChatMessage[]) => {
      messagesRef.current = next;
      setMessages(next);
      saveMessages(restaurantId, next);
    },
    [restaurantId],
  );

  useEffect(() => {
    const restored = loadMessages(restaurantId).map((m) =>
      // A request that was in flight when the page unloaded never finished.
      m.role === "user" && m.status === undefined ? { ...m, status: "cancelled" as const } : m,
    );
    messagesRef.current = restored;
    setMessages(restored);
    setHydrated(true);
    return () => controllerRef.current?.abort();
  }, [restaurantId]);

  const request = useCallback(
    async (userMessage: ChatMessage, base: ChatMessage[]): Promise<string | null> => {
      const controller = new AbortController();
      controllerRef.current = controller;
      setPending(true);
      setError(null);

      const withPending = [...base, { ...userMessage, status: undefined }];
      commit(withPending);

      try {
        const reply = await sendChatMessage({
          message: userMessage.content,
          restaurantId,
          history: toHistory(base),
          signal: controller.signal,
        });
        commit([
          ...base,
          { ...userMessage, status: "sent" },
          { id: createId(), role: "assistant", content: reply },
        ]);
        return reply;
      } catch (caught) {
        const cancelled = controller.signal.aborted;
        commit([...base, { ...userMessage, status: cancelled ? "cancelled" : "error" }]);
        if (!cancelled) setError({ messageId: userMessage.id, text: describeChatError(caught) });
        return null;
      } finally {
        if (controllerRef.current === controller) controllerRef.current = null;
        setPending(false);
      }
    },
    [commit, restaurantId],
  );

  const send = useCallback(
    (text: string) => {
      const content = text.trim().slice(0, MAX_MESSAGE_LENGTH);
      if (!content || controllerRef.current) return Promise.resolve(null);
      return request({ id: createId(), role: "user", content }, messagesRef.current);
    },
    [request],
  );

  /** Re-sends a failed or stopped message in place. */
  const retry = useCallback(
    (messageId: string) => {
      if (controllerRef.current) return Promise.resolve(null);
      const current = messagesRef.current;
      const index = current.findIndex((m) => m.id === messageId);
      if (index === -1) return Promise.resolve(null);
      const base = current.filter((_, i) => i !== index);
      return request(current[index], base);
    },
    [request],
  );

  const stop = useCallback(() => controllerRef.current?.abort(), []);

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    setError(null);
    commit([]);
  }, [commit]);

  return { messages, hydrated, pending, error, send, retry, stop, reset, maxLength: MAX_MESSAGE_LENGTH };
}
