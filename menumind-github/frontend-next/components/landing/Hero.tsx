import { AudioLines, ShieldCheck, Wheat } from "lucide-react";
import Image from "next/image";
import { Suspense } from "react";

import { LiveAsk, LiveAskPlaceholder } from "@/components/landing/LiveAsk";
import { Reveal } from "@/components/motion/Reveal";
import { Container } from "@/components/ui/Container";
import { getAssistantRestaurants } from "@/lib/data/restaurants";

const PROMISES = [
  { icon: ShieldCheck, label: "Answers from the real menu" },
  { icon: AudioLines, label: "Type or just speak" },
  { icon: Wheat, label: "Allergen-aware" },
];

/** Hero = the product: a live assistant you can ask right here. */
export function Hero() {
  return (
    <section className="relative isolate flex min-h-[100svh] items-center overflow-hidden pb-16 pt-28">
      {/* Candle-lit restaurant, pushed far back so the assistant is the focus. */}
      <div aria-hidden className="absolute inset-0 -z-20">
        <Image
          src="/restaurant-scene.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="scale-110 object-cover object-[50%_60%] opacity-35 blur-[3px]"
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(10,9,8,0.55)_0%,rgba(10,9,8,0.92)_60%,#0a0908_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-bg to-transparent" />
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[38%] -z-10 size-[44rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-wine/30 blur-[140px]"
      />

      <Container className="flex flex-col items-center text-center">
        <Reveal trigger="load">
          <p className="eyebrow">Your AI dining companion</p>
        </Reveal>
        <Reveal trigger="load" delay={0.06}>
          <h1 className="mt-5 text-balance font-display text-[2.75rem] font-medium leading-[0.98] tracking-tight text-ink sm:text-7xl lg:text-[5.25rem]">
            Ask the menu <em className="font-normal italic text-gold">anything.</em>
          </h1>
        </Reveal>
        <Reveal trigger="load" delay={0.12}>
          <p className="mx-auto mt-5 max-w-xl text-pretty text-[15px] leading-relaxed text-ink-muted sm:text-lg">
            Ingredients, spice, allergens, what to order tonight. Try it right here: answers come from the
            restaurant&apos;s own menu, and MenuMind says so when the menu doesn&apos;t know.
          </p>
        </Reveal>

        <Reveal trigger="load" delay={0.18} className="mt-6 w-full sm:mt-10">
          <Suspense fallback={<LiveAskPlaceholder />}>
            <LiveAskWithData />
          </Suspense>
        </Reveal>

        <Reveal trigger="load" delay={0.26}>
          <ul className="mt-12 flex flex-wrap justify-center gap-x-7 gap-y-3 text-sm text-ink-muted">
            {PROMISES.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2">
                <Icon className="size-4 text-amber" aria-hidden />
                {label}
              </li>
            ))}
          </ul>
        </Reveal>
      </Container>
    </section>
  );
}

async function LiveAskWithData() {
  try {
    const restaurants = await getAssistantRestaurants();
    return restaurants.length ? <LiveAsk restaurants={restaurants} /> : <LiveAskPlaceholder offline />;
  } catch {
    return <LiveAskPlaceholder offline />;
  }
}
