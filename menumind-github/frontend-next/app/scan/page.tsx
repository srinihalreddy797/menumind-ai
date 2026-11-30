import type { Metadata } from "next";
import Link from "next/link";

import { SiteHeader } from "@/components/layout/SiteHeader";
import { Reveal } from "@/components/motion/Reveal";
import { TableCodeForm } from "@/components/restaurant/TableCodeForm";
import { QrScanner } from "@/components/scan/QrScanner";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = {
  title: "Scan your table",
  description: "Open your restaurant's MenuMind menu from the QR code at your table.",
};

export default function ScanPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="relative flex min-h-[100svh] items-center overflow-hidden pb-20 pt-28 lg:py-32">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/3 -z-10 size-[42rem] -translate-x-1/2 rounded-full bg-champagne/30 blur-[140px]"
        />
        <Container className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* On phones the scanner comes first: it's what people came here to do. */}
          <Reveal trigger="load" className="w-full lg:order-last">
            <QrScanner />
          </Reveal>

          <Reveal trigger="load" delay={0.1}>
            <p className="eyebrow">Table check-in</p>
            <h1 className="mt-5 text-balance font-display text-5xl font-medium leading-[1.02] tracking-tight text-ink sm:text-6xl">
              Find your <em className="italic text-gold">restaurant.</em>
            </h1>
            <p className="mt-5 max-w-md leading-relaxed text-ink-muted">
              Point your camera at the QR code on your table. Your phone&apos;s camera app works too.
              If scanning isn&apos;t possible, type the code printed beside it.
            </p>
            <div className="mt-10 max-w-md">
              <TableCodeForm />
            </div>
            <p className="mt-8 text-sm text-ink-faint">
              No code?{" "}
              <Link href="/#restaurants" className="text-gold underline-offset-4 hover:underline">
                Browse all restaurants
              </Link>
            </p>
          </Reveal>
        </Container>
      </main>
    </>
  );
}
