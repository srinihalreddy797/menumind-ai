import { ArrowDown, AudioLines, Flame, QrCode, Wheat } from "lucide-react";
import Link from "next/link";
import { BurgerStage } from "@/components/home/BurgerStage";
import { Magnetic } from "@/components/motion/Magnetic";
import { LineReveal } from "@/components/motion/LineReveal";
import { Reveal } from "@/components/motion/Reveal";
import { buttonStyles } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

/** Fine paper fibre texture (SVG noise, no image request). */
const PAPER =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='p'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23p)'/%3E%3C/svg%3E\")";

const CAPABILITIES = [
  { icon: Wheat, label: "Ingredients & allergens" },
  { icon: Flame, label: "Spice, explained" },
  { icon: AudioLines, label: "Ask by voice" },
];

export function HomeHero() {
  return (
    <section className="relative isolate overflow-hidden bg-[#eae0d2] pb-16 pt-28 sm:pt-32 lg:min-h-[100svh] lg:pb-24">
      {/* Warm editorial environment: tonal light, caramel glow behind the burger, paper grain, soft fade into the page. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_12%_18%,#f2ebdd_0%,transparent_60%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_74%_52%,rgba(217,191,165,0.75)_0%,rgba(217,191,165,0.25)_28%,transparent_52%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_50%_at_50%_110%,rgba(185,97,67,0.08)_0%,transparent_70%)]" />
        <div className="absolute inset-0 opacity-[0.07] mix-blend-multiply" style={{ backgroundImage: PAPER }} />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-bg" />
      </div>
      <Container className="grid items-center gap-12 lg:grid-cols-[1.02fr_1fr] lg:gap-6">
        <div className="relative z-10 max-w-2xl">
          <Reveal trigger="load">
            <p className="eyebrow !text-[#8a4e33]">MenuMind AI · your dining companion</p>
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
          <BurgerStage />
        </Reveal>
      </Container>
    </section>
  );
}
