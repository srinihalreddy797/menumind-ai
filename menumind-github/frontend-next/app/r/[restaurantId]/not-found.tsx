"use client";

import { ArrowLeft, MessageCircle } from "lucide-react";
import { useParams } from "next/navigation";

import { LostPage } from "@/components/feedback/LostPage";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { restaurantHref } from "@/lib/navigation";

/** Shown for unknown dishes or pages inside a valid restaurant (the restaurant nav stays visible). */
export default function RestaurantSectionNotFound() {
  const { restaurantId } = useParams<{ restaurantId: string }>();

  return (
    <main id="main" className="py-20 sm:py-28">
      <Container>
        <LostPage
          eyebrow="Nothing on this plate"
          title={
            <>
              This dish isn&apos;t <em className="font-normal italic text-gold">on the menu.</em>
            </>
          }
          actions={
            <>
              <ButtonLink href={restaurantHref(restaurantId, "/menu")}>
                <ArrowLeft className="size-4" aria-hidden />
                Back to the menu
              </ButtonLink>
              <ButtonLink href={restaurantHref(restaurantId, "/chat")} variant="secondary">
                <MessageCircle className="size-4" aria-hidden />
                Ask MenuMind
              </ButtonLink>
            </>
          }
        >
          It may have been taken off the menu, or the link is from a different restaurant. MenuMind can help you find
          something similar.
        </LostPage>
      </Container>
    </main>
  );
}
