"use client";

import { RotateCcw } from "lucide-react";

import { LostPage } from "@/components/feedback/LostPage";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export default function RestaurantError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="main" className="py-20 sm:py-28">
      <Container>
        <LostPage
          eyebrow="A small kitchen mishap"
          title={
            <>
              Something went <em className="font-normal italic text-gold">wrong.</em>
            </>
          }
          actions={
            <>
              <Button onClick={reset}>
                <RotateCcw className="size-4" aria-hidden />
                Try again
              </Button>
              <ButtonLink href="/" variant="secondary">
                Back to home
              </ButtonLink>
            </>
          }
        >
          This part of the menu couldn&apos;t be shown. Please try again in a moment.
        </LostPage>
      </Container>
    </main>
  );
}
