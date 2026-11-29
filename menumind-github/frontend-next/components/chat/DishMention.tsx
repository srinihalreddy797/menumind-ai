import Image from "next/image";
import Link from "next/link";

import type { DishRef } from "@/lib/chat/dishMentions";
import { restaurantHref } from "@/lib/navigation";
import { formatPrice } from "@/lib/utils";

/** A dish named in an answer: links to its page, with a small photo preview on hover / focus. */
export function DishMention({ dish, children }: { dish: DishRef; children: string }) {
  return (
    <span className="group/mention relative inline">
      <Link
        href={restaurantHref(dish.restaurant_id, `/dish/${encodeURIComponent(dish.dish_id)}`)}
        className="font-medium text-gold underline decoration-gold/40 decoration-1 underline-offset-[3px] transition-colors hover:decoration-gold"
      >
        {children}
      </Link>
      <span
        aria-hidden
        className="mention-preview pointer-events-none absolute bottom-full left-0 z-30 mb-2 w-44 translate-y-1 overflow-hidden rounded-2xl bg-surface opacity-0 shadow-[0_0_0_1px_var(--color-line),0_18px_40px_-20px_rgba(60,40,25,0.45)] transition-all duration-200 group-hover/mention:translate-y-0 group-hover/mention:opacity-100 group-focus-within/mention:translate-y-0 group-focus-within/mention:opacity-100"
      >
        {dish.photo && (
          <span className="relative block aspect-[4/3]">
            <Image src={dish.photo} alt="" fill sizes="176px" className="object-cover" />
          </span>
        )}
        <span className="flex items-baseline justify-between gap-2 px-3 py-2">
          <span className="truncate font-display text-base text-ink">{dish.name}</span>
          {typeof dish.price === "number" && <span className="shrink-0 text-xs text-gold">{formatPrice(dish.price)}</span>}
        </span>
      </span>
    </span>
  );
}
