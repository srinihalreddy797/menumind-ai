"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { cleanTable } from "@/lib/qr";

const key = (restaurantId: string) => `menumind:table:${restaurantId}`;

/**
 * The table a guest scanned in at, kept for the visit (per restaurant, per tab).
 *
 * A QR code like /r/restaurant_101?table=4 sets it; navigating around the
 * restaurant afterwards keeps it. Ordering (Phase 7) will read the same value.
 *
 * Reads the router's search params rather than window.location: after a
 * client-side navigation (e.g. from the in-app scanner) effects can run before
 * the address bar updates.
 */
export function useTableNumber(restaurantId: string): string | null {
  const fromUrl = cleanTable(useSearchParams().get("table"));
  const [table, setTable] = useState<string | null>(fromUrl);

  useEffect(() => {
    try {
      if (fromUrl) sessionStorage.setItem(key(restaurantId), fromUrl);
      setTable(fromUrl ?? sessionStorage.getItem(key(restaurantId)));
    } catch {
      setTable(fromUrl);
    }
  }, [restaurantId, fromUrl]);

  return table;
}
