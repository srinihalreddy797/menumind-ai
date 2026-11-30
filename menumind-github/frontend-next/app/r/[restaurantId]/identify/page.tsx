import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Container } from "@/components/ui/Container";
import { DishIdentifier } from "@/components/vision/DishIdentifier";
import { getRestaurantMenu } from "@/lib/data/restaurants";
import { restaurantHref } from "@/lib/navigation";

export const metadata: Metadata = { title: "Identify a dish" };

export default async function IdentifyPage({ params }: { params: Promise<{ restaurantId: string }> }) {
  const { restaurantId } = await params;
  const menu = await getRestaurantMenu(restaurantId);

  return (
    <main id="main" className="relative">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/3 -z-10 h-[28rem] w-[50rem] rounded-full bg-champagne/30 blur-[140px]"
      />
      <Container className="pb-20 pt-8 sm:pt-12">
        <Link
          href={restaurantHref(menu.restaurant_id, "/menu")}
          className="inline-flex items-center gap-2 rounded-full py-2 pr-3 text-sm text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Back to menu
        </Link>
        <p className="eyebrow mt-6">Dish lens</p>
        <h1 className="mb-10 mt-3 text-balance font-display text-5xl font-medium leading-[1.02] tracking-tight text-ink sm:text-6xl">
          What&apos;s on that <em className="italic text-gold">plate?</em>
        </h1>
        <DishIdentifier restaurantId={menu.restaurant_id} restaurantName={menu.restaurant_name} />
      </Container>
    </main>
  );
}
