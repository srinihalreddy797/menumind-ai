import { Suspense } from "react";

import { ContourLines } from "@/components/art/ContourLines";
import { Chili, LemonSlice } from "@/components/art/Sketches";
import { SectionIntro } from "@/components/home/SectionIntro";
import { NextStep } from "@/components/home/journey/Journey";
import { JourneyAssistant } from "@/components/home/journey/JourneyAssistant";
import { LiveAskPlaceholder } from "@/components/landing/LiveAsk";
import { Reveal } from "@/components/motion/Reveal";
import { Container } from "@/components/ui/Container";
import { getAssistantRestaurants } from "@/lib/data/restaurants";

const WAYS = [
  { title: "Type it", text: "Ask in your own words: “Is this dairy-free?”, “What’s mild?”" },
  { title: "Or say it", text: "Tap the orb and speak. MenuMind answers out loud." },
];

export function AssistantSection() {
  return (
    <section id="assistant" className="relative py-28 sm:py-36">
      <Container className="grid items-center gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="relative lg:col-span-5">
          <SectionIntro
            number="04"
            eyebrow="Ask MenuMind"
            title={
              <>
                Ask before <em className="font-normal italic text-gold">you order.</em>
              </>
            }
          >
            One assistant, two ways to ask. It already knows the restaurant you chose, answers only from its menu,
            remembers the conversation, and says plainly when the menu doesn&apos;t know.
          </SectionIntro>
          <Reveal delay={0.1}>
            <dl className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-1">
              {WAYS.map((way, i) => (
                <div key={way.title} className="flex gap-4">
                  <span aria-hidden className="font-display text-3xl italic leading-none text-champagne">{i + 1}</span>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-[0.22em] text-ink">{way.title}</dt>
                    <dd className="mt-1.5 text-sm leading-relaxed text-ink-muted">{way.text}</dd>
                  </div>
                </div>
              ))}
            </dl>
            <p className="mt-8 flex items-center gap-3 text-sm text-ink-muted">
              <span aria-hidden className="h-px w-6 bg-gold" />
              Same conversation either way, saved for this restaurant.
            </p>
          </Reveal>
          <LemonSlice className="animate-float-slow absolute -bottom-24 right-6 hidden size-24 text-[#c9a33a]/70 lg:block" />
        </div>

        <Reveal delay={0.1} className="lg:col-span-7">
          <div className="relative overflow-hidden rounded-[2.5rem] bg-surface px-5 py-10 shadow-[0_0_0_1px_var(--color-line),0_50px_100px_-60px_rgba(60,40,25,0.45)] sm:px-10 sm:py-12">
            <ContourLines className="absolute -right-40 -top-40 size-[34rem] text-champagne/70" seed={23} rings={8} draw={false} />
            <Chili className="animate-float absolute left-6 top-6 size-14 text-accent/80" />
            <div className="relative">
              <Suspense fallback={<LiveAskPlaceholder />}>
                <AssistantWithData />
              </Suspense>
            </div>
          </div>
        </Reveal>
      </Container>
      <NextStep to="how-it-works" label="The whole experience" />
    </section>
  );
}

async function AssistantWithData() {
  try {
    const restaurants = await getAssistantRestaurants();
    return restaurants.length ? <JourneyAssistant restaurants={restaurants} /> : <LiveAskPlaceholder offline />;
  } catch {
    return <LiveAskPlaceholder offline />;
  }
}
