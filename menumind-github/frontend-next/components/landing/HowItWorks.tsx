import { BookOpen, MessageCircle, QrCode, ShoppingBag } from "lucide-react";

import { SectionHeading } from "@/components/landing/SectionHeading";
import { Reveal } from "@/components/motion/Reveal";
import { Container } from "@/components/ui/Container";

const STEPS = [
  {
    icon: QrCode,
    title: "Scan",
    body: "Scan the code at your table. MenuMind opens that restaurant's menu, with nothing to install.",
  },
  {
    icon: BookOpen,
    title: "Explore",
    body: "Browse dishes with spice, diet and allergen details taken straight from the menu.",
  },
  {
    icon: MessageCircle,
    title: "Ask",
    body: "Ask by voice or text. If something isn't on the menu, MenuMind says so instead of guessing.",
  },
  {
    icon: ShoppingBag,
    title: "Order",
    body: "Gather your picks, check the total, and share the list with your server.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-24 sm:py-32">
      <Container>
        <SectionHeading
          eyebrow="How it works"
          title={
            <>
              From table to taste in <em className="italic text-gold">four moments.</em>
            </>
          }
        />

        <ol className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, body }, index) => (
            <Reveal key={title} as="li" delay={index * 0.08}>
              <div className="surface group relative h-full overflow-hidden rounded-card p-7 transition-transform duration-500 ease-out hover:-translate-y-1">
                <span
                  aria-hidden
                  className="pointer-events-none absolute -right-3 -top-6 font-display text-[7rem] leading-none text-white/[0.035] transition-colors duration-500 group-hover:text-gold/[0.07]"
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="grid size-11 place-items-center rounded-full bg-gold/10 text-gold">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-6 font-display text-2xl text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{body}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </Container>
    </section>
  );
}
