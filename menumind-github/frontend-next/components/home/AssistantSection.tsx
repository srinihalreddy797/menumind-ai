import { Suspense } from "react";

import { ContourLines } from "@/components/art/ContourLines";
import { SectionIntro } from "@/components/home/SectionIntro";
import { LiveAsk, LiveAskPlaceholder } from "@/components/landing/LiveAsk";
import { Reveal } from "@/components/motion/Reveal";
import { Container } from "@/components/ui/Container";
import { getAssistantRestaurants } from "@/lib/data/restaurants";

/** What the assistant actually does (all live below: same RAG chat and voice as each restaurant's Ask tab). */
const CAPABILITIES = [
  { title: "Explain a dish", text: "What it is, how it's made and what's in it, from the menu." },
  { title: "Allergens & spice", text: "“Does it have nuts?” “How hot is it?” Answered plainly." },
  { title: "Compare", text: "“Biryani or the curry?” Two dishes, side by side." },
  { title: "Recommend", text: "“Something vegetarian under ₹300?” Picks come only from the menu." },
  { title: "Follow-ups", text: "It remembers the conversation, so “is it spicy?” just works." },
  { title: "Voice", text: "Tap the orb and speak; MenuMind answers out loud." },
];

export function AssistantSection() {
  return (
    <section id="assistant" className="relative isolate overflow-hidden bg-wine-deep py-28 text-cream sm:py-36">
      {/* faint champagne contours in the wine */}
      <ContourLines className="pointer-events-none absolute -left-60 -top-60 -z-10 size-[44rem] text-champagne/15" seed={23} rings={9} draw={false} />
      <Container className="grid items-center gap-16 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <SectionIntro
            tone="dark"
            number="04"
            eyebrow="AI dining assistant"
            title={
              <>
                Ask before <em>you order.</em>
              </>
            }
          >
            Type or simply speak. MenuMind answers from the restaurant&apos;s own menu, remembers what you said, and
            tells you plainly when the menu doesn&apos;t know. Try it here.
          </SectionIntro>
          <Reveal delay={0.1}>
            <dl className="mt-12 grid gap-x-8 gap-y-6 sm:grid-cols-2">
              {CAPABILITIES.map((c, i) => (
                <div key={c.title} className="flex gap-4 border-t border-cream/15 pt-4">
                  <span aria-hidden className="font-display text-xl italic leading-none text-champagne">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-[0.22em] text-cream">{c.title}</dt>
                    <dd className="mt-1.5 text-sm leading-relaxed text-cream/75">{c.text}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>

        <Reveal delay={0.1} className="lg:col-span-7">
          <div className="relative overflow-hidden bg-surface px-5 py-10 text-ink shadow-[0_60px_120px_-50px_rgba(0,0,0,0.6)] sm:px-10 sm:py-12">
            <ContourLines className="absolute -right-40 -top-40 size-[34rem] text-champagne/60" seed={23} rings={8} draw={false} />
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
    return restaurants.length ? <LiveAsk restaurants={restaurants} orbSize={128} /> : <LiveAskPlaceholder offline />;
  } catch {
    return <LiveAskPlaceholder offline />;
  }
}
