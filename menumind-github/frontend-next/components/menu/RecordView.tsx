"use client";

import { useEffect } from "react";

import { recordRecent } from "@/lib/recent";

/** Remembers (in this browser only) that this dish was opened, for "Recently viewed". */
export function RecordView({ restaurantId, dishId }: { restaurantId: string; dishId: string }) {
  useEffect(() => recordRecent(restaurantId, dishId), [restaurantId, dishId]);
  return null;
}
