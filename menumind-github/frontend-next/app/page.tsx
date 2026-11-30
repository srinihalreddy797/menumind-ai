import { Suspense, type ReactNode } from "react";

import { BackendOfflineHint, StatusPanel } from "@/components/feedback/StatusPanel";
import { AssistantSection } from "@/components/home/AssistantSection";
import { DishSpotlight } from "@/components/home/DishSpotlight";
import { FinalCta } from "@/components/home/FinalCta";
import { HomeHero } from "@/components/home/HomeHero";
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
      <SiteHeader />
      {/* The story: know your plate → how it works → where to eat → what's on the plate → ask → bon appétit. */}
      <main id="main" className="relative z-[1]">
        <HomeHero />

        <section id="how-it-works" className="py-28 sm:py-36">
          <Container>
            <SectionIntro
              number="01"
              eyebrow="How it works"
              compact
              title={
                <>
                  From the table, <em>to the first bite.</em>
                </>
              }
              className="lg:ml-auto lg:max-w-[34rem] lg:text-right [&>div]:lg:ml-auto [&>p]:lg:justify-end"
            >
              Five small steps between sitting down and ordering with confidence.
            </SectionIntro>
            <div className="mt-16 lg:mt-6">
              <StoryLine />
            </div>
          </Container>
        </section>

        <section id="restaurants" className="py-28 sm:py-36">
          <Container>
            <SectionIntro
              number="02"
              eyebrow="Restaurants"
              title={
                <>
                  A table worth <em>discovering.</em>
                </>
              }
            >
              Each restaurant has its own page: its menu, every dish explained, and an assistant that knows only that
              menu. Choose one, or scan the code on your table.
            </SectionIntro>
            <div className="mt-20 sm:mt-28">
              <Suspense fallback={<SectionSkeleton tall />}>
                <WithHomeData render={(d) => <RestaurantExplorer restaurants={d.restaurants} />} />
              </Suspense>
            </div>
          </Container>
        </section>

        <section id="discover" className="py-28 sm:py-36">
          <Container>
            <SectionIntro
              number="03"
              eyebrow="Discover dishes"
              title={
                <>
                  More than just <em>a dish name.</em>
                </>
              }
              className="lg:ml-auto lg:text-right [&>div]:lg:ml-auto [&>p]:lg:justify-end"
            >
              Ingredients, heat, allergens, calories and diet, exactly as each restaurant lists them. Where the menu is
              silent, MenuMind says so.
            </SectionIntro>
            <div className="mt-20 sm:mt-28">
              <Suspense fallback={<SectionSkeleton tall />}>
                <WithHomeData render={(d) => <DishSpotlight dishes={d.spotlight} />} />
              </Suspense>
            </div>
          </Container>
        </section>

        <AssistantSection />

        <FinalCta />
      </main>
      <SiteFooter />
    </>
  );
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
      <div className={`skeleton ${tall ? "h-[32rem]" : "h-72"}`} />
      <div className={`skeleton ${tall ? "h-[32rem]" : "h-72"}`} />
    </div>
  );
}
