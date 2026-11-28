import { Suspense, type ReactNode } from "react";

import { BackendOfflineHint, StatusPanel } from "@/components/feedback/StatusPanel";
import { AssistantSection } from "@/components/home/AssistantSection";
import { FinalCta } from "@/components/home/FinalCta";
import { FoodIntelligence } from "@/components/home/FoodIntelligence";
import { HomeHero } from "@/components/home/HomeHero";
import { JourneyProvider, NextStep } from "@/components/home/journey/Journey";
import { MenuDiscovery } from "@/components/home/MenuDiscovery";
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
      {/* One customer journey: choose a restaurant → explore its menu → understand a dish → ask MenuMind. */}
      <JourneyProvider>
        <main id="main" className="relative z-[1]">
          <HomeHero />

          <section id="restaurants" className="py-28 sm:py-36">
            <Container>
              <SectionIntro
                number="01"
                eyebrow="Choose a restaurant"
                title={
                  <>
                    Pull up a chair, <em className="font-normal italic text-gold">anywhere.</em>
                  </>
                }
              >
                Start where you&apos;re eating. Each restaurant keeps its own menu, prices and allergen notes. Choose one
                here, or scan the code on your table.
              </SectionIntro>
              <div className="mt-16 sm:mt-24">
                <Suspense fallback={<SectionSkeleton tall />}>
                  <WithHomeData render={(d) => <RestaurantExplorer restaurants={d.restaurants} />} />
                </Suspense>
              </div>
              <NextStep to="menu" label="Explore its menu" />
            </Container>
          </section>

          <section id="menu" className="py-28 sm:py-36">
            <Container>
              <SectionIntro
                number="02"
                eyebrow="Explore the menu"
                title={
                  <>
                    A closer look at <em className="font-normal italic text-gold">what&apos;s cooking.</em>
                  </>
                }
                className="lg:ml-auto lg:text-right [&>div]:lg:ml-auto [&>p]:lg:justify-end"
              />
              <div className="mt-14 sm:mt-16">
                <Suspense fallback={<SectionSkeleton />}>
                  <WithHomeData render={(d) => <MenuDiscovery restaurants={d.restaurants} />} />
                </Suspense>
              </div>
              <NextStep to="intelligence" label="Understand a dish" />
            </Container>
          </section>

          <section id="intelligence" className="py-28 sm:py-36">
            <Container>
              <SectionIntro
                number="03"
                eyebrow="Dish intelligence"
                title={
                  <>
                    Read a dish <em className="font-normal italic text-gold">like a chef.</em>
                  </>
                }
              >
                Ingredients, spice, allergens, diet and nutrition, straight from the restaurant&apos;s menu. Where the menu is
                silent, MenuMind says so rather than guessing.
              </SectionIntro>
              <div className="mt-16 sm:mt-20">
                <Suspense fallback={<SectionSkeleton tall />}>
                  <WithHomeData render={(d) => <FoodIntelligence restaurants={d.restaurants} />} />
                </Suspense>
              </div>
              <NextStep to="assistant" label="Ask before you order" />
            </Container>
          </section>

          <AssistantSection />

          <section id="how-it-works" className="py-28 sm:py-36">
            <Container>
              <SectionIntro
                number="05"
                eyebrow="How it works"
                title={
                  <>
                    From the table, <em className="font-normal italic text-gold">to the first bite.</em>
                  </>
                }
                className="lg:ml-auto lg:text-right [&>div]:lg:ml-auto [&>p]:lg:justify-end"
              >
                The same four steps, whether you scan the code on your table or start right here.
              </SectionIntro>
              <div className="mt-16 lg:mt-6">
                <StoryLine />
              </div>
            </Container>
          </section>

          <FinalCta />
        </main>
      </JourneyProvider>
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
      <div className={`skeleton rounded-[2rem] ${tall ? "h-[32rem]" : "h-72"}`} />
      <div className={`skeleton rounded-[2rem] ${tall ? "h-[32rem]" : "h-72"}`} />
    </div>
  );
}
