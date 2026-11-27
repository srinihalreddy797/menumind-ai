import { ArrowDown, AudioLines, Flame, QrCode, Wheat } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { DishStage } from "@/components/home/DishStage";
import { Magnetic } from "@/components/motion/Magnetic";
import { LineReveal } from "@/components/motion/LineReveal";
import { Reveal } from "@/components/motion/Reveal";
import { buttonStyles } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { getHomeDataSafe } from "@/lib/data/home";

const CAPABILITIES = [
  { icon: Wheat, label: "Ingredients & allergens" },
  { icon: Flame, label: "Spice, explained" },
  { icon: AudioLines, label: "Ask by voice" },
];

export function HomeHero() {
  return (
    <section className="relative overflow-hidden pb-16 pt-28 sm:pt-32 lg:min-h-[100svh] lg:pb-20">
      <Container className="grid items-center gap-12 lg:grid-cols-[1.02fr_1fr] lg:gap-6">
        <div className="relative z-10 max-w-2xl">
          <Reveal trigger="load">
            <p className="eyebrow">MenuMind AI · your dining companion</p>
          </Reveal>

          <h1 className="mt-6 font-display text-[3.15rem] font-medium leading-[0.95] tracking-[-0.02em] text-ink sm:text-7xl lg:text-[5.6rem]">
            <LineReveal
              delay={0.05}
              lines={[
                <>A little more</>,
                <em key="u" className="text-shine font-normal italic text-gold" style={{ ["--shine-delay" as string]: "0.9s" }}>
                  understanding.
                </em>,
                <>A lot more</>,
                <em key="f" className="text-shine font-normal italic text-gold" style={{ ["--shine-delay" as string]: "1.5s" }}>
                  flavour.
                </em>,
              ]}
            />
          </h1>

          <Reveal trigger="load" delay={0.45}>
            <p className="mt-8 max-w-md text-pretty text-[17px] leading-relaxed text-ink-muted">
              Discover every dish beyond its description. Understand ingredients, spice levels and allergens. Ask
              MenuMind and make confident dining decisions.
            </p>
          </Reveal>

          <Reveal trigger="load" delay={0.55} className="mt-10 flex flex-wrap items-center gap-4">
            <Magnetic>
              <Link href="#restaurants" className={buttonStyles({ size: "lg" })}>
                Explore restaurants
                <ArrowDown className="size-4" aria-hidden />
              </Link>
            </Magnetic>
            <Magnetic>
              <Link href="/scan" className={buttonStyles({ size: "lg", variant: "secondary" })}>
                <QrCode className="size-4" aria-hidden />
                Scan table QR
              </Link>
            </Magnetic>
          </Reveal>

          <Reveal trigger="load" delay={0.65}>
            <ul className="mt-12 flex flex-wrap gap-x-7 gap-y-3 border-t border-line pt-6 text-sm text-ink-muted">
              {CAPABILITIES.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-2">
                  <Icon className="size-4 text-gold" aria-hidden />
                  {label}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <Reveal trigger="load" delay={0.2} className="relative mx-auto w-full max-w-[40rem]">
          <Suspense fallback={<DishStage dish={null} />}>
            <HeroDish />
          </Suspense>
        </Reveal>
      </Container>
    </section>
  );
}

async function HeroDish() {
  const data = await getHomeDataSafe();
  return <DishStage dish={data?.featured ?? null} />;
}
