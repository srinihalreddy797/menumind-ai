"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import type { DishRef } from "@/lib/chat/dishMentions";
import { restaurantHref } from "@/lib/navigation";
import { readRecent } from "@/lib/recent";
import { formatPrice } from "@/lib/utils";

/** The last few dishes this guest opened here. Hidden until there is something to show. */
export function RecentlyViewed({ restaurantId, dishes }: { restaurantId: string; dishes: DishRef[] }) {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => setIds(readRecent(restaurantId)), [restaurantId]);
  const byId = new Map(dishes.map((d) => [d.dish_id, d]));
  const recent = ids.map((id) => byId.get(id)).filter((d): d is DishRef => Boolean(d)).slice(0, 4);
  if (!recent.length) return null;

  return (
    <section aria-labelledby="recent" className="reveal-load">
      <h2 id="recent" className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-faint">
        Recently viewed
      </h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {recent.map((dish) => (
          <li key={dish.dish_id}>
            <Link
              href={restaurantHref(dish.restaurant_id, `/dish/${encodeURIComponent(dish.dish_id)}`)}
              className="group flex items-center gap-3 rounded-2xl bg-surface p-2 pr-4 shadow-[0_0_0_1px_var(--color-line)] transition-shadow hover:shadow-[0_0_0_1px_var(--color-gold)]"
            >
              <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-surface-2">
                {dish.photo && <Image src={dish.photo} alt="" fill sizes="56px" className="object-cover" />}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-display text-lg leading-tight text-ink group-hover:text-gold">{dish.name}</span>
                {typeof dish.price === "number" && <span className="text-xs text-ink-muted">{formatPrice(dish.price)}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
