import { ArrowLeft, QrCode } from "lucide-react";

import { LostPage } from "@/components/feedback/LostPage";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="grid min-h-[100svh] place-items-center py-24">
        <Container>
          <LostPage
            eyebrow="Not on the menu"
            title={
              <>
                We couldn&apos;t find that <em className="font-normal italic text-gold">table.</em>
              </>
            }
            actions={
              <>
                <ButtonLink href="/#restaurants">
                  <ArrowLeft className="size-4" aria-hidden />
                  All restaurants
                </ButtonLink>
                <ButtonLink href="/scan" variant="secondary">
                  <QrCode className="size-4" aria-hidden />
                  Enter a table code
                </ButtonLink>
              </>
            }
          >
            The restaurant or page you&apos;re looking for doesn&apos;t exist. Check the code on your table, or choose from
            the restaurants we know.
          </LostPage>
        </Container>
      </main>
    </>
  );
}
