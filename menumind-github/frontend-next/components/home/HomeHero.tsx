import { ArrowDown } from "lucide-react";
import Link from "next/link";

import { BurgerStage } from "@/components/home/BurgerStage";
import { LineReveal } from "@/components/motion/LineReveal";
import { Magnetic } from "@/components/motion/Magnetic";
import { Reveal } from "@/components/motion/Reveal";
import { buttonStyles } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ScanQrIcon } from "@/components/ui/ScanQrIcon";

/** Fine paper fibre texture (SVG noise, no image request). */
const PAPER =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='p'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23p)'/%3E%3C/svg%3E\")";

/**
 * Editorial hero: "KNOW YOUR / PLATE." set huge, with the interactive 3D burger between the
 * lines: the first line sits behind it, "PLATE." overlaps its lower corner, and the standfirst
 * and actions sit in the open space beside it. Geometry lives in `.hero-stage` (globals.css).
 */
export function HomeHero() {
  return (
    <section className="relative isolate overflow-hidden bg-[var(--hero-bg)] pb-16 pt-28 sm:pt-32 lg:min-h-[100svh] lg:pb-20">
      {/* Warm editorial environment: tonal light, a champagne glow behind the burger, paper grain, a soft fade into the page. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_12%_18%,var(--hero-glow)_0%,transparent_60%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_42%_58%,var(--hero-halo)_0%,var(--hero-halo-soft)_26%,transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_50%_at_50%_110%,rgba(84,21,31,0.08)_0%,transparent_70%)]" />
        <div className="absolute inset-0 opacity-[0.07] mix-blend-multiply" style={{ backgroundImage: PAPER }} />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-bg" />
      </div>

      <Container>
        <div className="hero-stage">
          <Reveal trigger="load">
            <p className="eyebrow !text-[var(--hero-accent)]">MenuMind AI · your dining companion</p>
          </Reveal>

          <h1 className="mt-5 font-editorial text-[length:var(--F)] font-medium uppercase leading-[0.86] tracking-[-0.035em] text-headline [&_.line-rise]:whitespace-nowrap">
            <span className="relative z-0 block">
              <LineReveal delay={0.05} lines={["Know your"]} />
            </span>
            <span className="hero-line2 relative z-20 block lg:pointer-events-none">
              <LineReveal delay={0.2} lines={["Plate."]} />
            </span>
          </h1>

          <div className="hero-aside mt-8 max-w-md">
            <Reveal trigger="load" delay={0.4}>
              <p className="font-display text-[clamp(2rem,1.4rem+1.6vw,2.75rem)] italic leading-none text-gold">
                <span className="text-shine" style={{ ["--shine-delay" as string]: "1.2s" }}>
                  Before your first bite.
                </span>
              </p>
            </Reveal>
            <Reveal trigger="load" delay={0.5}>
              <p className="mt-5 max-w-sm text-pretty text-[15px] leading-relaxed text-ink-muted xl:text-[17px]">
                Discover restaurants, understand every ingredient and make confident dining decisions with AI.
              </p>
            </Reveal>
            <Reveal trigger="load" delay={0.6} className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Magnetic>
                <Link href="#restaurants" className={buttonStyles({ size: "lg", className: "group xl:h-12 xl:px-5" })}>
                  Explore restaurants
                  <ArrowDown className="size-4 transition-transform duration-300 ease-out group-hover:translate-y-0.5 group-focus-visible:translate-y-0.5" aria-hidden />
                </Link>
              </Magnetic>
              <Link
                href="/scan"
                className="group inline-flex items-center gap-2 py-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-ink underline-offset-[6px] transition-colors hover:text-gold hover:underline"
              >
                <ScanQrIcon />
                Scan table QR
              </Link>
            </Reveal>
          </div>

          <Reveal trigger="load" delay={0.15} className="hero-burger relative mx-auto mt-12 w-full max-w-[30rem] lg:mt-0 lg:max-w-none">
            <BurgerStage />
          </Reveal>
        </div>
      </Container>

      {/* Quiet scroll cue (desktop, where the hero fills the screen) */}
      <a
        href="#how-it-works"
        className="group absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.28em] text-[var(--hero-accent)] transition-colors hover:text-ink lg:flex"
      >
        <span>Scroll</span>
        <span aria-hidden className="relative h-10 w-px overflow-hidden bg-[var(--hero-accent)]/25">
          <span className="scroll-cue-bead absolute inset-x-0 top-0 h-4 bg-gradient-to-b from-transparent to-[#7a2a36]" />
        </span>
        <span className="sr-only">to the next section</span>
      </a>
    </section>
  );
}
