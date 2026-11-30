import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { LineReveal } from "@/components/motion/LineReveal";
import { Magnetic } from "@/components/motion/Magnetic";
import { Reveal } from "@/components/motion/Reveal";
import { buttonStyles } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ScanQrIcon } from "@/components/ui/ScanQrIcon";
import { CAPTION_CLASS, ILLUSTRATIVE_CAPTION } from "@/lib/imagery";
import { cn } from "@/lib/utils";

/** Closing spread: a full-bleed photograph under a deep wine wash, the last line set huge. */
export function FinalCta() {
  return (
    <section className="relative isolate flex min-h-[88svh] items-end overflow-hidden bg-wine-deep text-cream">
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="parallax-media absolute inset-0">
          <Image
            src="/images/food/grilled-fish.jpg"
            alt=""
            fill
            sizes="100vw"
            className="object-cover [filter:saturate(0.85)_contrast(1.1)_brightness(0.8)]"
          />
        </div>
        {/* wine wash: deep at the foot where the type sits, thinner above so the food shows through */}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(56,18,27,0.55)_0%,rgba(56,18,27,0.72)_45%,rgba(40,12,19,0.95)_100%)]" />
      </div>
      <span className={cn(CAPTION_CLASS, "!bottom-auto top-4")}>{ILLUSTRATIVE_CAPTION}</span>

      <Container className="relative pb-20 pt-40 sm:pb-28">
        <Reveal>
          <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-champagne">
            <span className="font-display text-base normal-case italic tracking-normal">05</span>
            <span aria-hidden className="h-px w-10 bg-champagne/50" />
            Bon appétit
          </p>
        </Reveal>
        <h2 className="mt-6 max-w-6xl font-editorial text-[clamp(2.9rem,1.4rem+6.4vw,8.4rem)] font-medium uppercase leading-[0.88] tracking-[-0.035em]">
          <LineReveal
            lines={[
              "Your next",
              "favourite dish",
              <em key="a" className="font-normal italic text-champagne">
                awaits.
              </em>,
            ]}
          />
        </h2>
        <div className="mt-10 flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
          <Reveal delay={0.2}>
            <p className="max-w-md text-pretty text-[17px] leading-relaxed text-cream/80">
              Choose a restaurant, open its menu and ask anything. Know your plate before your first bite.
            </p>
          </Reveal>
          <Reveal delay={0.3} className="flex flex-wrap gap-3">
            <Magnetic>
              <Link href="#restaurants" className={buttonStyles({ size: "lg", className: "group bg-cream text-wine hover:bg-champagne hover:text-wine-deep" })}>
                Explore MenuMind
                <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </Magnetic>
            <Link
              href="/scan"
              className={buttonStyles({ size: "lg", variant: "secondary", className: "group text-cream shadow-[inset_0_0_0_1px_rgba(245,240,231,0.4)] hover:bg-cream hover:text-wine" })}
            >
              <ScanQrIcon />
              Scan table QR
            </Link>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
