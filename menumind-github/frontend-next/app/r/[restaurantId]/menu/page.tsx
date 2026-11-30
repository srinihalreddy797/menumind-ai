import { Camera, Columns2 } from "lucide-react";
import type { Metadata } from "next";

import { ButtonLink } from "@/components/ui/Button";
import { restaurantHref } from "@/lib/navigation";

import { MenuBrowser } from "@/components/menu/MenuBrowser";
import { PreferencesButton } from "@/components/preferences/PreferencesButton";
import { Container } from "@/components/ui/Container";
import { getRestaurantMenu } from "@/lib/data/restaurants";
import { filtersFromParams } from "@/lib/menuFilters";

export const metadata: Metadata = { title: "Menu" };

export default async function MenuPage({
  params,
  searchParams,
}: {
  params: Promise<{ restaurantId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ restaurantId }, query] = await Promise.all([params, searchParams]);
  const menu = await getRestaurantMenu(restaurantId);

  return (
    <main id="main" className="relative">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[28rem] w-[56rem] -translate-x-1/2 rounded-full bg-champagne/30 blur-[140px]"
      />
      <Container className="pb-20 pt-12 sm:pt-16">
        <div className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">The menu</p>
            <h1 className="mt-3 text-5xl font-editorial font-medium uppercase leading-[0.9] tracking-[-0.03em] text-headline sm:text-7xl">
              {menu.restaurant_name}
            </h1>
            <p className="mt-4 font-display text-2xl italic text-gold">More than just a dish name.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
            <PreferencesButton align="right" />
            <ButtonLink href={restaurantHref(menu.restaurant_id, "/compare")} variant="ghost">
              <Columns2 className="size-4" aria-hidden />
              Compare
            </ButtonLink>
            <ButtonLink href={restaurantHref(menu.restaurant_id, "/identify")} variant="secondary">
              <Camera className="size-4" aria-hidden />
              Identify a dish by photo
            </ButtonLink>
          </div>
        </div>
        <MenuBrowser
          items={menu.items}
          restaurantId={menu.restaurant_id}
          initialFilters={filtersFromParams(query)}
        />
      </Container>
    </main>
  );
}
