"use client";

import { ArrowLeft } from "lucide-react";
import { useParams } from "next/navigation";

import { StatusPanel } from "@/components/feedback/StatusPanel";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { restaurantHref } from "@/lib/navigation";

/** Shown for unknown dishes or pages inside a valid restaurant (the restaurant nav stays visible). */
export default function RestaurantSectionNotFound() {
  const { restaurantId } = useParams<{ restaurantId: string }>();

  return (
    <main id="main" className="py-20">
      <Container className="max-w-xl">
        <StatusPanel
          headingLevel={1}
          title="We couldn't find that"
          description="The dish or order may no longer exist, or the link is from a different restaurant."
        >
          <ButtonLink href={restaurantHref(restaurantId, "/menu")} variant="secondary">
            <ArrowLeft className="size-4" aria-hidden />
            Back to the menu
          </ButtonLink>
        </StatusPanel>
      </Container>
    </main>
  );
}
