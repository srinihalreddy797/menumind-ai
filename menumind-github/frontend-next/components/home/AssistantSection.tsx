import { Suspense } from "react";

import { ContourLines } from "@/components/art/ContourLines";
import { Chili, LemonSlice } from "@/components/art/Sketches";
import { SectionIntro } from "@/components/home/SectionIntro";
import { LiveAsk, LiveAskPlaceholder } from "@/components/landing/LiveAsk";
import { Reveal } from "@/components/motion/Reveal";
import { Container } from "@/components/ui/Container";
import { getAssistantRestaurants } from "@/lib/data/restaurants";

/** What the assistant actually does (all live below: same RAG chat and voice as each restaurant's Ask tab). */
const CAPABILITIES = [
  { title: "Text chat", text: "Ask in your own words, about any dish on the menu." },
  { title: "Voice", text: "Tap the orb and speak; MenuMind answers out loud." },
  { title: "Follow-ups", text: "“Is it spicy?” after “Tell me about the biryani” just works." },
  { title: "Recommendations", text: "“Something vegetarian under ₹300?” Picks come only from the menu." },
];

export function AssistantSection() {
  return (
    <section id="assistant" className="relative py-28 sm:py-36">
      <Container className="grid items-center gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="relative lg:col-span-5">
          <SectionIntro
            number="01"
            eyebrow="Voice & chat assistant"
            title={
              <>
                Just ask, <em className="font-normal italic text-gold">out loud.</em>
              </>
            }
          >
            Tap the orb and speak, or type. MenuMind answers from the restaurant&apos;s own menu, reads the answer back,
            remembers what you said, and tells you plainly when the menu doesn&apos;t know. Try it here.
          </SectionIntro>
          <Reveal delay={0.1}>
            <dl className="mt-10 grid gap-x-8 gap-y-6 sm:grid-cols-2">
              {CAPABILITIES.map((c, i) => (
                <div key={c.title} className="flex gap-4">
                  <span aria-hidden className="font-display text-3xl italic leading-none text-champagne">{i + 1}</span>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-[0.22em] text-ink">{c.title}</dt>
                    <dd className="mt-1.5 text-sm leading-relaxed text-ink-muted">{c.text}</dd>
                  </div>
                </div>
              ))}
            </dl>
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
    return restaurants.length ? <LiveAsk restaurants={restaurants} orbSize={168} /> : <LiveAskPlaceholder offline />;
  } catch {
    return <LiveAskPlaceholder offline />;
  }
}
