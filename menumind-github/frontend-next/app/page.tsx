import { Suspense, type ReactNode } from "react";

import { Ornament } from "@/components/art/Ornament";
import { BackendOfflineHint, StatusPanel } from "@/components/feedback/StatusPanel";
import { AssistantSection } from "@/components/home/AssistantSection";
import { ExplodedDish } from "@/components/home/ExplodedDish";
import { FinalCta } from "@/components/home/FinalCta";
import { RestaurantExplorer } from "@/components/home/RestaurantExplorer";
import { SectionIntro } from "@/components/home/SectionIntro";
import { StoryLine } from "@/components/home/StoryLine";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { Container } from "@/components/ui/Container";
import { getHomeDataSafe } from "@/lib/data/home";

export default function HomePage() {
  return (
    <>
      <SmoothScroll />
      {/* The page opens on a coloured hero, so the header floats as a capsule from the start. */}
      <SiteHeader solid />
      {/* The story: the menu talking back (hero) → a dish taken apart → 01 ask it, by voice or text →
          02 how it works → 03 pick a restaurant → a closing invitation. */}
      <main id="main" className="relative z-[1]">
        {/* Scroll-driven exploded view of a real menu dish: it comes apart into labelled ingredients, then plates up. */}
        <section id="inside-the-dish" aria-label="Inside the dish">
          <Suspense fallback={<ExplodedDish dish={null} />}>
            <InsideTheDish />
          </Suspense>
        </section>
        {/* A soft hand-off from the footage's warm cream into the page's ivory. */}
        <div aria-hidden className="h-32 bg-gradient-to-b from-[#f7e3ca] to-bg sm:h-40" />

        <AssistantSection />

        <Ornament />

        <section id="how-it-works" className="py-28 sm:py-36">
          <Container>
            <SectionIntro
              number="02"
              eyebrow="How it works"
              title={
                <>
                  From the table, <em className="font-normal italic text-gold">to the first bite.</em>
                </>
              }
              className="lg:ml-auto lg:text-right [&>div]:lg:ml-auto [&>p]:lg:justify-end"
            >
              Five small steps between sitting down and ordering with confidence.
            </SectionIntro>
            <div className="mt-16 lg:mt-6">
              <StoryLine />
            </div>
          </Container>
        </section>

        <Ornament />

        <section id="restaurants" className="py-28 sm:py-36">
          <Container>
            <SectionIntro
              number="03"
              eyebrow="Restaurants"
              title={
                <>
                  Pull up a chair, <em className="font-normal italic text-gold">anywhere.</em>
                </>
              }
            >
              Each restaurant has its own page: its menu, every dish explained, and an assistant that knows only that
              menu. Choose one, or scan the code on your table.
            </SectionIntro>
            <div className="mt-16 sm:mt-24">
              <Suspense fallback={<SectionSkeleton tall />}>
                <WithHomeData render={(d) => <RestaurantExplorer restaurants={d.restaurants} />} />
              </Suspense>
            </div>
          </Container>
        </section>

        <Ornament />

        <FinalCta />
      </main>
      <SiteFooter />
    </>
  );
}

/** The exploded-view dish: Veg Hakka Noodles from the menu data (labels, price, links); static copy if offline. */
async function InsideTheDish() {
  const data = await getHomeDataSafe();
  const dish = data?.dishes.find((d) => /hakka/i.test(d.name)) ?? null;
  // The hero's card stack: every dish on the menus, the noodles first (the story that follows).
  const dishes = data ? [...(dish ? [dish] : []), ...data.dishes.filter((d) => d !== dish)] : [];
  return <ExplodedDish dish={dish} dishes={dishes} offline={!data} />;
}

/** Streams a data-driven section; shows a calm offline note if the backend is unreachable or asleep. */
async function WithHomeData({ render }: { render: (data: NonNullable<Awaited<ReturnType<typeof getHomeDataSafe>>>) => ReactNode }) {
  const data = await getHomeDataSafe();
  if (!data || data.restaurants.length === 0) {
    return (
      <StatusPanel
        title="The kitchen is warming up"
        description={
          <>
            Menus couldn&apos;t be loaded just now. The free server may be waking up, so try again in a minute. Running locally?{" "}
            <BackendOfflineHint />
          </>
        }
      />
    );
  }
  return <>{render(data)}</>;
}

function SectionSkeleton({ tall = false }: { tall?: boolean }) {
  return (
    <div className="grid gap-8 lg:grid-cols-2" aria-hidden>
      <div className={`skeleton rounded-[2rem] ${tall ? "h-[32rem]" : "h-72"}`} />
      <div className={`skeleton rounded-[2rem] ${tall ? "h-[32rem]" : "h-72"}`} />
    </div>
  );
}
