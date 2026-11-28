import { ArrowDown, ArrowUpRight, Camera, MessageCircle } from "lucide-react";
import Link from "next/link";

import { ContourLines } from "@/components/art/ContourLines";
import { Chili, LemonSlice } from "@/components/art/Sketches";
import { DishGallery } from "@/components/home/DishGallery";
import { FoodIntelligence } from "@/components/home/FoodIntelligence";
import { SectionIntro } from "@/components/home/SectionIntro";
import { LiveAsk } from "@/components/landing/LiveAsk";
import { Reveal } from "@/components/motion/Reveal";
import { buttonStyles } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { buildSuggestions } from "@/lib/chat/suggestions";
import { getRestaurantMenu } from "@/lib/data/restaurants";
import { describeSpiceRange, summarizeMenu } from "@/lib/menu";
import { restaurantHref } from "@/lib/navigation";
import { formatPrice } from "@/lib/utils";

/**
 * A restaurant's own page, following the guest's journey inside it:
 * its menu → understand a dish → ask MenuMind (about this menu only).
 */
export default async function RestaurantOverviewPage({ params }: { params: Promise<{ restaurantId: string }> }) {
  const { restaurantId } = await params;
  const menu = await getRestaurantMenu(restaurantId);
  const summary = summarizeMenu(menu.items);
  const hasDishes = menu.items.length > 0;
  // The assistant here knows exactly one restaurant; its suggestions come from this menu.
  const assistant = [
    { restaurant_id: menu.restaurant_id, restaurant_name: menu.restaurant_name, suggestions: buildSuggestions(menu.items, 5) },
  ];

  const stats = [
    { label: "Dishes", value: String(summary.dishCount) },
    { label: "Vegetarian", value: String(summary.vegCount) },
    { label: "Price range", value: summary.priceRange ? `${formatPrice(summary.priceRange.min)}–${summary.priceRange.max}` : "—" },
    { label: "Heat", value: describeSpiceRange(summary.spiceRange) ?? "—" },
  ];

  return (
    <main id="main" className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[34rem] w-[60rem] -translate-x-1/2 rounded-full bg-wine/25 blur-[140px]"
      />

      {/* Welcome */}
      <Container className="pb-8 pt-14 sm:pt-20">
        <Reveal trigger="load">
          <p className="eyebrow">Welcome to</p>
          <h1 className="mt-4 text-balance font-display text-5xl font-medium leading-[0.98] tracking-tight text-ink sm:text-7xl">
            {menu.restaurant_name}
          </h1>
          {summary.categories.length > 0 && <p className="mt-5 text-ink-muted">{summary.categories.join("  ·  ")}</p>}
        </Reveal>

        <Reveal trigger="load" delay={0.08}>
          <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-8 border-y border-line py-8 sm:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label}>
                <dt className="text-xs uppercase tracking-[0.18em] text-ink-faint">{stat.label}</dt>
                <dd className="mt-2 font-display text-3xl text-ink">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>

        <Reveal trigger="load" delay={0.14} className="mt-8 flex flex-wrap gap-3">
          <a href="#menu" className={buttonStyles({ className: "group" })}>
            See the menu
            <ArrowDown className="size-4 transition-transform duration-300 group-hover:translate-y-0.5" aria-hidden />
          </a>
          <a href="#ask" className={buttonStyles({ variant: "secondary" })}>
            <MessageCircle className="size-4" aria-hidden />
            Ask MenuMind
          </a>
          <Link href={restaurantHref(menu.restaurant_id, "/identify")} className={buttonStyles({ variant: "ghost" })}>
            <Camera className="size-4" aria-hidden />
            Identify a dish by photo
          </Link>
        </Reveal>
      </Container>

      {/* 01 · The menu */}
      <section id="menu" aria-label="The menu" className="py-20 sm:py-28">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionIntro
              number="01"
              eyebrow="The menu"
              title={
                <>
                  What&apos;s on <em className="font-normal italic text-gold">the table.</em>
                </>
              }
            >
              Every dish {menu.restaurant_name} serves. Open one for its full story.
            </SectionIntro>
            <Link
              href={restaurantHref(menu.restaurant_id, "/menu")}
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-ink"
            >
              <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat pb-0.5 transition-[background-size] duration-500 group-hover:bg-[length:100%_1px]">
                Full menu with filters
              </span>
              <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>
          <div className="mt-14 sm:mt-20">
            {hasDishes ? (
              <DishGallery dishes={menu.items} />
            ) : (
              <p className="text-ink-muted">This restaurant hasn&apos;t added any dishes yet.</p>
            )}
          </div>
        </Container>
      </section>

      {/* 02 · Dish intelligence */}
      {hasDishes && (
        <section id="dish-intelligence" aria-label="Dish intelligence" className="py-20 sm:py-28">
          <Container>
            <SectionIntro
              number="02"
              eyebrow="Dish intelligence"
              title={
                <>
                  Read a dish <em className="font-normal italic text-gold">like a chef.</em>
                </>
              }
              className="lg:ml-auto lg:text-right [&>div]:lg:ml-auto [&>p]:lg:justify-end"
            >
              Ingredients, spice, allergens, diet and nutrition, straight from this menu. Where it&apos;s silent, MenuMind says
              so rather than guessing.
            </SectionIntro>
            <div className="mt-14 sm:mt-20">
              <FoodIntelligence dishes={menu.items} />
            </div>
          </Container>
        </section>
      )}

      {/* 03 · Ask MenuMind */}
      <section id="ask" aria-label="Ask MenuMind" className="relative py-20 sm:py-28">
        <Container className="grid items-center gap-14 lg:grid-cols-12 lg:gap-10">
          <div className="relative lg:col-span-5">
            <SectionIntro
              number="03"
              eyebrow="Ask MenuMind"
              title={
                <>
                  Ask before <em className="font-normal italic text-gold">you order.</em>
                </>
              }
            >
              This assistant only knows {menu.restaurant_name}&apos;s menu. Type or tap the orb and speak; follow-up questions
              remember the conversation.
            </SectionIntro>
            <Reveal delay={0.1}>
              <Link
                href={restaurantHref(menu.restaurant_id, "/chat")}
                className="group mt-8 inline-flex items-center gap-1.5 text-sm font-semibold text-ink"
              >
                <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat pb-0.5 transition-[background-size] duration-500 group-hover:bg-[length:100%_1px]">
                  Open the full conversation
                </span>
                <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </Reveal>
            <LemonSlice className="animate-float-slow absolute -bottom-24 right-6 hidden size-24 text-[#c9a33a]/70 lg:block" />
          </div>

          <Reveal delay={0.1} className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-[2.5rem] bg-surface px-5 py-10 shadow-[0_0_0_1px_var(--color-line),0_50px_100px_-60px_rgba(60,40,25,0.45)] sm:px-10 sm:py-12">
              <ContourLines className="absolute -right-40 -top-40 size-[34rem] text-champagne/70" seed={29} rings={8} draw={false} />
              <Chili className="animate-float absolute left-6 top-6 size-14 text-accent/80" />
              <div className="relative">
                <LiveAsk restaurants={assistant} orbSize={128} />
              </div>
            </div>
          </Reveal>
        </Container>
      </section>
    </main>
  );
}
