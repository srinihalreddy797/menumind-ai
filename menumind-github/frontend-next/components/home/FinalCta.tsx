import { ArrowDown } from "lucide-react";
import Link from "next/link";

import { ContourLines } from "@/components/art/ContourLines";
import { Cardamom, Chili, Garlic, LeafSprig, LemonSlice, StarAnise } from "@/components/art/Sketches";
import { Magnetic } from "@/components/motion/Magnetic";
import { PointerParallax } from "@/components/motion/PointerParallax";
import { LineReveal } from "@/components/motion/LineReveal";
import { Reveal } from "@/components/motion/Reveal";
import { buttonStyles } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

/**
 * Ingredients arranged in a loose wreath around generative contours. `depth` (px) is how far
 * each one drifts with the mouse: the bigger, nearer-looking ingredients move more.
 */
const WREATH = [
  { Icon: LeafSprig, depth: 34, className: "left-[6%] top-[14%] size-28 -rotate-12 text-[#5e8a4e]/75" },
  { Icon: Chili, depth: 28, className: "right-[8%] top-[8%] size-24 rotate-6 text-accent" },
  { Icon: StarAnise, depth: 18, className: "left-[12%] bottom-[12%] size-20 text-amber/70" },
  { Icon: LemonSlice, depth: 26, className: "right-[14%] bottom-[10%] size-24 text-[#c9a33a]/75" },
  { Icon: Garlic, depth: 12, className: "left-[44%] -top-2 size-16 text-ink/30" },
  { Icon: Cardamom, depth: 14, className: "right-[40%] -bottom-4 size-16 text-[#6f8f4f]/70" },
];

export function FinalCta() {
  return (
    <section className="relative overflow-hidden py-32 sm:py-44">
      <PointerParallax className="pointer-events-none absolute inset-0">
        <div
          className="absolute inset-0 transition-[translate] duration-700 ease-out"
          style={{ translate: "calc(var(--mx, 0) * -10px) calc(var(--my, 0) * -10px)" }}
        >
          <ContourLines className="absolute left-1/2 top-1/2 size-[56rem] -translate-x-1/2 -translate-y-1/2 text-champagne/80" seed={41} rings={11} draw={false} />
        </div>
        {WREATH.map(({ Icon, depth, className }, i) => (
          // `translate` (parallax) composes with the floating `transform` animation.
          <Icon
            key={i}
            className={`animate-float absolute hidden transition-[translate] duration-700 ease-out sm:block ${className}`}
            style={{ animationDelay: `${-i * 1.3}s`, translate: `calc(var(--mx, 0) * ${depth}px) calc(var(--my, 0) * ${depth}px)` }}
          />
        ))}
      </PointerParallax>

      <Container className="relative text-center">
        <h2 className="mx-auto max-w-5xl text-balance font-display text-[clamp(2.75rem,1.6rem+4.6vw,6rem)] font-medium leading-[0.98] tracking-[-0.02em] text-ink">
          <LineReveal
            lines={[
              "Your next meal deserves",
              <em key="d" className="text-shine font-normal italic text-gold">
                a little more understanding.
              </em>,
            ]}
          />
        </h2>
        <Reveal delay={0.2}>
          <p className="mx-auto mt-8 max-w-md text-pretty text-[17px] leading-relaxed text-ink-muted">
            Let MenuMind help you understand every dish before your first bite.
          </p>
        </Reveal>
        <Reveal delay={0.3} className="mt-10 flex justify-center">
          <Magnetic>
            <Link href="#restaurants" className={buttonStyles({ size: "lg" })}>
              Explore MenuMind AI
              <ArrowDown className="size-4" aria-hidden />
            </Link>
          </Magnetic>
        </Reveal>
      </Container>
    </section>
  );
}
