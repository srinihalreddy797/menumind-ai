import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { DietMarker } from "@/components/menu/DietMarker";
import { DishVisual } from "@/components/menu/DishVisual";
import { SpiceMeter } from "@/components/menu/SpiceMeter";
import { ComparePicker } from "@/components/menu/ComparePicker";
import { FitBadge } from "@/components/preferences/FitBadge";
import { Container } from "@/components/ui/Container";
import { getRestaurantMenu } from "@/lib/data/restaurants";
import { DISH_PHOTO_SIZES } from "@/lib/imagery";
import { dietKind, SPICE_LABEL, spiceBand } from "@/lib/menu";
import { restaurantHref } from "@/lib/navigation";
import type { Dish } from "@/lib/types";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Compare dishes" };

const NOT_LISTED = <span className="text-ink-faint">Not listed</span>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function ComparePage({
  params,
  searchParams,
}: {
  params: Promise<{ restaurantId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ restaurantId }, query] = await Promise.all([params, searchParams]);
  const menu = await getRestaurantMenu(restaurantId);
  const find = (id: string) => menu.items.find((d) => d.dish_id === id) ?? null;
  const a = find(first(query.a));
  const b = find(first(query.b));
  const chosen = [a, b].filter((d): d is Dish => Boolean(d));

  // Ingredients both dishes list, highlighted in each column.
  const shared = a && b ? new Set(a.ingredients.map((i) => i.toLowerCase()).filter((i) => b.ingredients.some((j) => j.toLowerCase() === i))) : new Set<string>();

  const rows: Array<{ label: string; cell: (d: Dish) => ReactNode }> = [
    { label: "Price", cell: (d) => (typeof d.price === "number" ? <span className="font-display text-2xl text-gold">{formatPrice(d.price)}</span> : NOT_LISTED) },
    {
      label: "Diet",
      cell: (d) => {
        const kind = dietKind(d);
        return kind === "unknown" ? NOT_LISTED : <span className="inline-flex items-center gap-2"><DietMarker kind={kind} />{kind === "veg" ? "Vegetarian" : "Non-veg"}</span>;
      },
    },
    {
      label: "Spice",
      cell: (d) => {
        const band = spiceBand(d.spice_level);
        return band ? <span className="inline-flex items-center gap-2"><SpiceMeter level={d.spice_level} />{SPICE_LABEL[band]} · {d.spice_level}/10</span> : NOT_LISTED;
      },
    },
    { label: "Calories", cell: (d) => (d.calories != null ? `${d.calories} kcal` : NOT_LISTED) },
    { label: "Allergens", cell: (d) => (d.allergens.length ? d.allergens.map((x) => x[0].toUpperCase() + x.slice(1)).join(", ") : <span className="text-ink-faint">None listed</span>) },
    {
      label: "Ingredients",
      cell: (d) =>
        d.ingredients.length ? (
          <ul className="flex flex-wrap gap-1.5">
            {d.ingredients.map((i) => (
              <li key={i} className={shared.has(i.toLowerCase()) ? "rounded-full bg-gold/15 px-2.5 py-1 text-xs capitalize text-gold" : "rounded-full bg-ink/[0.05] px-2.5 py-1 text-xs capitalize text-ink"}>
                {i}
              </li>
            ))}
          </ul>
        ) : (
          NOT_LISTED
        ),
    },
    { label: "Portion", cell: (d) => d.portion?.trim() || NOT_LISTED },
    { label: "Category", cell: (d) => d.category ?? NOT_LISTED },
  ];

  return (
    <main id="main" className="relative">
      <Container className="pb-24 pt-12 sm:pt-16">
        <p className="eyebrow">Side by side</p>
        <h1 className="mt-3 font-display text-5xl font-medium leading-none tracking-tight text-ink sm:text-6xl">
          Compare <em className="font-normal italic text-gold">two dishes.</em>
        </h1>
        <p className="mt-4 max-w-xl text-ink-muted">Everything here is exactly what {menu.restaurant_name}&apos;s menu lists; gaps say &ldquo;Not listed&rdquo;.</p>

        <div className="mt-10 max-w-3xl">
          <ComparePicker options={menu.items.map((d) => ({ id: d.dish_id, name: d.name }))} a={a?.dish_id ?? ""} b={b?.dish_id ?? ""} />
        </div>

        {chosen.length === 0 ? (
          <p className="mt-12 text-ink-muted">Choose two dishes to see them side by side.</p>
        ) : (
          <div className="mt-12 overflow-x-auto">
            <table className="w-full min-w-[36rem] table-fixed border-separate border-spacing-0 text-left text-sm">
              <caption className="sr-only">Comparison of {chosen.map((d) => d.name).join(" and ")}</caption>
              <colgroup>
                <col className="w-32 sm:w-40" />
                {chosen.map((d) => <col key={d.dish_id} />)}
              </colgroup>
              <thead>
                <tr>
                  <td />
                  {chosen.map((d) => (
                    <th key={d.dish_id} scope="col" className="px-4 pb-6 align-bottom font-normal">
                      <Link href={restaurantHref(d.restaurant_id, `/dish/${encodeURIComponent(d.dish_id)}`)} className="group block">
                        <span className="relative block">
                          <DishVisual dish={d} className="aspect-[16/10] rounded-[1.5rem]" sizes={DISH_PHOTO_SIZES} />
                          <FitBadge dish={d} className="absolute left-3 top-3" />
                        </span>
                        <span className="mt-4 block font-display text-3xl leading-tight text-ink group-hover:text-gold">{d.name}</span>
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label}>
                    <th scope="row" className="border-t border-line py-4 pr-4 align-top text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-faint">
                      {row.label}
                    </th>
                    {chosen.map((d) => (
                      <td key={d.dish_id} className="border-t border-line px-4 py-4 align-top text-ink">
                        {row.cell(d)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {shared.size > 0 && <p className="mt-4 text-xs text-ink-faint">Highlighted ingredients appear in both dishes.</p>}
          </div>
        )}
      </Container>
    </main>
  );
}
