"use client";

import { Printer, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/Button";
import { SITE_URL } from "@/lib/config";
import { MAX_TABLES, parseTables } from "@/lib/qr";
import type { Restaurant } from "@/lib/types";

function isUnreachableFromPhones(origin: string) {
  try {
    const { hostname } = new URL(origin);
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
  } catch {
    return true;
  }
}

type Card = { table: string; url: string; image: string };

export function QrSheet({ restaurants }: { restaurants: Restaurant[] }) {
  const [restaurantId, setRestaurantId] = useState(restaurants[0]?.restaurant_id ?? "");
  const [tableInput, setTableInput] = useState("1-6");
  const [origin, setOrigin] = useState<string | null>(SITE_URL);
  const [cards, setCards] = useState<Card[]>([]);

  const tables = useMemo(() => parseTables(tableInput), [tableInput]);
  const restaurant = restaurants.find((r) => r.restaurant_id === restaurantId);

  useEffect(() => {
    if (!SITE_URL) setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (!origin || !restaurantId) return;
    let cancelled = false;
    (async () => {
      const QRCode = (await import("qrcode")).default;
      const next = await Promise.all(
        tables.map(async (table) => {
          const url = `${origin}/r/${encodeURIComponent(restaurantId)}?table=${encodeURIComponent(table)}`;
          const image = await QRCode.toDataURL(url, { errorCorrectionLevel: "M", margin: 1, width: 480 });
          return { table, url, image };
        }),
      );
      if (!cancelled) setCards(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [origin, restaurantId, tables]);

  return (
    <div>
      <div className="surface grid gap-5 rounded-card p-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end print:hidden">
        <label className="flex flex-col gap-2 text-sm text-ink">
          Restaurant
          <select
            value={restaurantId}
            onChange={(e) => setRestaurantId(e.target.value)}
            className="h-11 rounded-full bg-surface-2 px-4 text-ink focus:outline-none focus-visible:shadow-[0_0_0_1.5px_var(--color-gold)]"
          >
            {restaurants.map((r) => (
              <option key={r.restaurant_id} value={r.restaurant_id}>
                {r.restaurant_name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-2 text-sm text-ink">
          Tables
          <input
            value={tableInput}
            onChange={(e) => setTableInput(e.target.value.slice(0, 120))}
            placeholder="e.g. 1-12, 20, T1"
            aria-describedby="tables-hint"
            className="h-11 rounded-full bg-surface-2 px-4 text-ink placeholder:text-ink-faint focus:outline-none focus-visible:shadow-[0_0_0_1.5px_var(--color-gold)]"
          />
        </label>
        <Button onClick={() => window.print()} disabled={!cards.length}>
          <Printer className="size-4" aria-hidden />
          Print {cards.length || ""} codes
        </Button>
        <p id="tables-hint" className="text-xs text-ink-faint sm:col-span-3">
          Use ranges and commas. Up to {MAX_TABLES} tables per sheet. Each code opens the menu with that table number.
        </p>
      </div>

      {origin && isUnreachableFromPhones(origin) && (
        <div role="alert" className="mt-5 flex items-start gap-3 rounded-2xl bg-amber/10 p-4 text-sm text-ink print:hidden">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber" aria-hidden />
          <p>
            These codes point to <code className="text-gold">{origin}</code>, which phones can&apos;t open. Fine
            for testing on this computer. Before printing for real tables, set{" "}
            <code className="text-gold">NEXT_PUBLIC_SITE_URL</code> to the app&apos;s public address.
          </p>
        </div>
      )}

      {tables.length === 0 ? (
        <p className="mt-10 text-center text-sm text-ink-muted print:hidden">Enter at least one table number.</p>
      ) : (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 print:mt-0 print:grid-cols-2 print:gap-6">
          {cards.map((card) => (
            <li
              key={card.table}
              className="flex break-inside-avoid flex-col items-center rounded-card bg-[#fbf6ee] p-6 text-center text-[#1a1210]"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7a1f32]">
                {restaurant?.restaurant_name}
              </p>
              <p className="mt-1 font-display text-4xl font-medium">Table {card.table}</p>
              {/* eslint-disable-next-line @next/next/no-img-element -- data URL generated in the browser */}
              <img src={card.image} alt={`QR code for table ${card.table}`} className="mt-4 aspect-square w-48" />
              <p className="mt-4 text-sm">Scan to explore the menu and ask MenuMind</p>
              <p className="mt-1 text-[11px] text-[#6b5d52]">
                Or enter code <span className="font-semibold">{restaurantId}?table={card.table}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
