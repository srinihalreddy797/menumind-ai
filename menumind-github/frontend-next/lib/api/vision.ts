import { ApiError, apiRequest } from "@/lib/api/client";
import type { Dish } from "@/lib/types";

/** Mirrors VisionResponse in backend/schemas.py. */
export type VisionResult = {
  restaurant_id: string;
  is_food: boolean;
  observed: string;
  reason: string;
  confidence: "high" | "medium" | "low" | null;
  match: Dish | null;
  alternative: Dish | null;
};

export function identifyDish({
  restaurantId,
  imageBase64,
  signal,
}: {
  restaurantId: string;
  imageBase64: string;
  signal?: AbortSignal;
}): Promise<VisionResult> {
  return apiRequest<VisionResult>("/vision/identify", {
    method: "POST",
    body: { restaurant_id: restaurantId, image_base64: imageBase64 },
    signal,
    // One Gemini call (20s per attempt, one retry) plus upload time.
    timeoutMs: 60_000,
  });
}

export function describeVisionError(error: unknown): string {
  if (!(error instanceof ApiError)) return "Something went wrong. Please try again.";
  if (error.isUnreachable) {
    return error.message.includes("too long")
      ? "Analysing the photo took too long. Please try again."
      : "Can't reach MenuMind right now. Check your connection and try again.";
  }
  // 400 (bad photo) and 502 (AI unavailable / usage limit) carry customer-safe details.
  if (error.status === 400 || error.status === 502) return error.message;
  return "MenuMind couldn't analyse that photo right now. Please try again.";
}
