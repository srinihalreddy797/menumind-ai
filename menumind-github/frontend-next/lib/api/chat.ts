import { ApiError, apiRequest } from "@/lib/api/client";
import type { ChatHistoryItem } from "@/lib/types";

/**
 * A turn is usually ~5s. The backend bounds its worst case (two Gemini calls,
 * 20s per attempt, one retry each) to roughly 85s, so wait slightly longer than that.
 */
const CHAT_TIMEOUT_MS = 90_000;

export async function sendChatMessage({
  message,
  restaurantId,
  history,
  signal,
}: {
  message: string;
  restaurantId: string;
  history: ChatHistoryItem[];
  signal?: AbortSignal;
}): Promise<string> {
  const data = await apiRequest<{ reply: string }>("/chat", {
    method: "POST",
    body: { message, restaurant_id: restaurantId, history },
    signal,
    timeoutMs: CHAT_TIMEOUT_MS,
  });

  if (typeof data.reply !== "string" || !data.reply.trim()) {
    throw new ApiError("MenuMind returned an empty answer.", 502);
  }
  return data.reply;
}

/** Customer-facing wording for chat failures. */
export function describeChatError(error: unknown): string {
  if (!(error instanceof ApiError)) return "Something went wrong. Please try again.";
  if (error.isUnreachable) return error.message.includes("too long")
    ? "MenuMind took too long to answer. Please try again."
    : "Can't reach MenuMind right now. Check your connection and try again.";
  // The backend's 502 details are already customer-safe (e.g. usage limit reached).
  if (error.status === 502) return error.message || "The AI service didn't respond. Please try again.";
  if (error.status === 400) return error.message;
  return "MenuMind couldn't answer that just now. Please try again.";
}
