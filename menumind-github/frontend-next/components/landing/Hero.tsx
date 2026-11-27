import { ArrowDown, AudioLines, QrCode, ShieldCheck, Wheat } from "lucide-react";
import Image from "next/image";

import { Reveal } from "@/components/motion/Reveal";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

const PROMISES = [
  { icon: ShieldCheck, label: "Answers from the real menu" },
  { icon: AudioLines, label: "Voice or text" },
  { icon: Wheat, label: "Allergen-aware" },
];

export function Hero() {
  return (
    <section className="relative isolate flex min-h-[100svh] items-end overflow-hidden lg:items-center">
      {/* Photography: full-bleed on mobile, right-weighted on desktop so it never upscales badly. */}
      <div className="absolute inset-0 -z-10 lg:left-auto lg:w-[64%]">
        <Image
          src="/restaurant-scene.png"
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 64vw, 100vw"
          className="object-cover object-[50%_35%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/75 to-bg/25 lg:bg-gradient-to-r lg:from-bg lg:via-bg/40 lg:to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-bg to-transparent" />
      </div>

      {/* Ambient candlelight */}
      <div
        aria-hidden
        className="pointer-events-none absolute -left-40 top-1/4 -z-10 size-[36rem] rounded-full bg-wine/25 blur-[120px]"
      />

      <Container className="pb-20 pt-36 lg:py-32">
        <div className="max-w-2xl">
          <Reveal trigger="load">
            <Badge tone="wine" className="mb-7 backdrop-blur">
              <span className="size-1.5 rounded-full bg-gold" aria-hidden />
              Your AI dining companion
            </Badge>
          </Reveal>

          <Reveal trigger="load" delay={0.08}>
            <h1 className="text-balance font-display text-[3.1rem] font-medium leading-[0.98] tracking-tight text-ink sm:text-7xl lg:text-[5.5rem]">
              Every dish on the menu,{" "}
              <em className="font-normal italic text-gold">understood.</em>
            </h1>
          </Reveal>

          <Reveal trigger="load" delay={0.16}>
            <p className="mt-7 max-w-xl text-pretty text-base leading-relaxed text-ink-muted sm:text-lg">
              Scan your table and ask anything about ingredients, spice, allergens or what to order
              tonight. MenuMind answers from the restaurant&apos;s own menu, and tells you when the
              menu doesn&apos;t say.
            </p>
          </Reveal>

          <Reveal trigger="load" delay={0.24} className="mt-10 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="#restaurants" size="lg">
              Explore restaurants
              <ArrowDown className="size-4" aria-hidden />
            </ButtonLink>
            <ButtonLink href="/scan" size="lg" variant="secondary">
              <QrCode className="size-4" aria-hidden />
              Scan table QR
            </ButtonLink>
          </Reveal>

          <Reveal trigger="load" delay={0.32}>
            <ul className="mt-14 flex flex-wrap gap-x-7 gap-y-3 text-sm text-ink-muted">
              {PROMISES.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-2">
                  <Icon className="size-4 text-amber" aria-hidden />
                  {label}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
