import { ArrowRight, Camera, MessageCircle, Mic, Sparkles } from "lucide-react";
import Link from "next/link";

import { DietMarker } from "@/components/menu/DietMarker";
import { SpiceMeter } from "@/components/menu/SpiceMeter";
import { Reveal } from "@/components/motion/Reveal";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { VoiceOrb } from "@/components/voice/VoiceOrb";
import { getRestaurantMenu } from "@/lib/data/restaurants";
import { describeSpiceRange, dietKind, groupByCategory, summarizeMenu } from "@/lib/menu";
import { restaurantHref } from "@/lib/navigation";
import { formatPrice } from "@/lib/utils";

export default async function RestaurantOverviewPage({
  params,
}: {
  params: Promise<{ restaurantId: string }>;
}) {
  const { restaurantId } = await params;
  const menu = await getRestaurantMenu(restaurantId);
  const summary = summarizeMenu(menu.items);
  const groups = groupByCategory(menu.items);

  const stats = [
    { label: "Dishes", value: String(summary.dishCount) },
    { label: "Vegetarian", value: String(summary.vegCount) },
    {
      label: "Price range",
      value: summary.priceRange
        ? `${formatPrice(summary.priceRange.min)}–${summary.priceRange.max}`
        : "—",
    },
    { label: "Heat", value: describeSpiceRange(summary.spiceRange) ?? "—" },
  ];

  return (
    <main id="main" className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[34rem] w-[60rem] -translate-x-1/2 rounded-full bg-wine/25 blur-[140px]"
      />

      <Container className="pb-12 pt-14 sm:pt-20">
        <Reveal trigger="load">
          <p className="eyebrow">Welcome to</p>
          <h1 className="mt-4 text-balance font-display text-5xl font-medium leading-[0.98] tracking-tight text-ink sm:text-7xl">
            {menu.restaurant_name}
          </h1>
          {summary.categories.length > 0 && (
            <p className="mt-5 text-ink-muted">{summary.categories.join("  ·  ")}</p>
          )}
        </Reveal>

        <Reveal trigger="load" delay={0.08}>
          <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label}>
                <dt className="text-xs uppercase tracking-[0.18em] text-ink-faint">{stat.label}</dt>
                <dd className="mt-2 font-display text-3xl text-ink">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </Container>

      <Container className="grid gap-6 pb-16 lg:grid-cols-[0.9fr_1.1fr]">
        <Reveal trigger="load" delay={0.12}>
          <section
            aria-labelledby="ask-heading"
            className="glass relative flex h-full flex-col items-center overflow-hidden rounded-[2rem] px-8 py-10 text-center"
          >
            <Badge tone="gold" className="self-center">
              <Sparkles className="size-3.5" aria-hidden />
              Your menu assistant
            </Badge>
            <VoiceOrb state="idle" size={180} className="mt-4" />
            <h2 id="ask-heading" className="mt-2 font-display text-3xl text-ink">
              Ask MenuMind
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-muted">
              Ask about ingredients, spice, allergens or what to order. Answers come from{" "}
              {menu.restaurant_name}&apos;s menu.
            </p>
            <ButtonLink href={restaurantHref(menu.restaurant_id, "/chat")} className="mt-7">
              <MessageCircle className="size-4" aria-hidden />
              Start a conversation
            </ButtonLink>
            <div className="mt-5 flex items-center gap-2 text-xs text-ink-faint">
              <Mic className="size-3.5" aria-hidden />
              Tap the microphone in the chat to ask out loud
            </div>
            <Link
              href={restaurantHref(menu.restaurant_id, "/identify")}
              className="mt-2 flex items-center gap-2 text-xs text-gold underline-offset-4 hover:underline"
            >
              <Camera className="size-3.5" aria-hidden />
              Or identify a dish from a photo
            </Link>
          </section>
        </Reveal>

        <Reveal trigger="load" delay={0.18}>
          <section aria-labelledby="glance-heading" className="surface h-full rounded-[2rem] p-6 sm:p-8">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="glance-heading" className="font-display text-3xl text-ink">
                Menu at a glance
              </h2>
              <Link
                href={restaurantHref(menu.restaurant_id, "/menu")}
                className="flex items-center gap-1 text-sm text-gold underline-offset-4 hover:underline"
              >
                Full menu
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </div>

            {groups.length === 0 ? (
              <p className="mt-8 text-sm text-ink-muted">This restaurant hasn&apos;t added any dishes yet.</p>
            ) : (
              <div className="mt-6 flex flex-col gap-7">
                {groups.map((group) => (
                  <div key={group.category}>
                    <h3 className="eyebrow">{group.category}</h3>
                    <ul className="mt-2">
                      {group.dishes.map((dish) => (
                        <li
                          key={dish.dish_id}
                          className="[&:not(:last-child)]:shadow-[0_1px_0_var(--color-line)]"
                        >
                          <Link
                            href={restaurantHref(menu.restaurant_id, `/dish/${encodeURIComponent(dish.dish_id)}`)}
                            className="-mx-3 flex items-center gap-4 rounded-xl px-3 py-3 transition-colors hover:bg-white/[0.03]"
                          >
                          <DietMarker kind={dietKind(dish)} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[15px] text-ink">{dish.name}</p>
                            {dish.description && (
                              <p className="mt-0.5 line-clamp-1 text-xs text-ink-faint">
                                {dish.description}
                              </p>
                            )}
                          </div>
                          <SpiceMeter level={dish.spice_level} className="hidden sm:inline-flex" />
                          <span className="w-16 shrink-0 text-right font-display text-lg text-gold">
                            {formatPrice(dish.price)}
                          </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </section>
        </Reveal>
      </Container>
    </main>
  );
}
