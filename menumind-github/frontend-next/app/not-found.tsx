import { ArrowLeft, QrCode } from "lucide-react";

import { SiteHeader } from "@/components/layout/SiteHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="grid min-h-[100svh] place-items-center">
        <Container className="max-w-xl text-center">
          <p className="eyebrow">Not on the menu</p>
          <h1 className="mt-5 font-display text-5xl font-medium leading-tight text-ink sm:text-6xl">
            We couldn&apos;t find that <em className="italic text-gold">table.</em>
          </h1>
          <p className="mt-5 text-ink-muted">
            The restaurant or page you&apos;re looking for doesn&apos;t exist. Check the code on your
            table, or choose from the restaurants we know.
          </p>
          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink href="/#restaurants">
              <ArrowLeft className="size-4" aria-hidden />
              All restaurants
            </ButtonLink>
            <ButtonLink href="/scan" variant="secondary">
              <QrCode className="size-4" aria-hidden />
              Enter a table code
            </ButtonLink>
          </div>
        </Container>
      </main>
    </>
  );
}
