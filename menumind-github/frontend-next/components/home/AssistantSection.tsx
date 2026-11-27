import { Suspense } from "react";

import { ContourLines } from "@/components/art/ContourLines";
import { Chili, LemonSlice } from "@/components/art/Sketches";
import { SectionIntro } from "@/components/home/SectionIntro";
import { LiveAsk, LiveAskPlaceholder } from "@/components/landing/LiveAsk";
import { Reveal } from "@/components/motion/Reveal";
import { Container } from "@/components/ui/Container";
import { getAssistantRestaurants } from "@/lib/data/restaurants";

const EXAMPLES = [
  "Which dishes are suitable for a light dinner?",
  "Does Paneer Tikka contain dairy?",
  "Suggest something spicy without dairy.",
];

export function AssistantSection() {
  return (
    <section id="assistant" className="relative py-28 sm:py-36">
      <Container className="grid items-center gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="relative lg:col-span-5">
          <SectionIntro
            number="03"
            eyebrow="The assistant"
            title={
              <>
                Ask before <em className="font-normal italic text-gold">you order.</em>
              </>
            }
          >
            Type or simply speak. MenuMind answers from the restaurant&apos;s own menu, remembers what you said, and
            tells you plainly when the menu doesn&apos;t know.
          </SectionIntro>
          <Reveal delay={0.1}>
            <ul className="mt-10 space-y-3 text-sm text-ink-muted">
              {["Real menu data, never invented dishes", "Follow-up questions remember context", "Voice in, voice out, on your phone"].map(
                (line) => (
                  <li key={line} className="flex items-center gap-3">
                    <span aria-hidden className="h-px w-6 bg-gold" />
                    {line}
                  </li>
                ),
              )}
            </ul>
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
    </section>
  );
}

async function AssistantWithData() {
  try {
    const restaurants = await getAssistantRestaurants();
    return restaurants.length ? <LiveAsk restaurants={restaurants} examples={EXAMPLES} orbSize={128} /> : <LiveAskPlaceholder offline />;
  } catch {
    return <LiveAskPlaceholder offline />;
  }
}
