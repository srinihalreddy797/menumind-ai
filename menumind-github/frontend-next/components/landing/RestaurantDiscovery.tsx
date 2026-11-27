import { QrCode } from "lucide-react";
import { Suspense } from "react";

import { BackendOfflineHint, StatusPanel } from "@/components/feedback/StatusPanel";
import { SectionHeading } from "@/components/landing/SectionHeading";
import { Reveal } from "@/components/motion/Reveal";
import { RestaurantCard, RestaurantCardSkeleton } from "@/components/restaurant/RestaurantCard";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ApiError } from "@/lib/api/client";
import { getRestaurantSummaries } from "@/lib/data/restaurants";

export function RestaurantDiscovery() {
  return (
    <section id="restaurants" className="py-24 sm:py-32">
      <Container>
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            eyebrow="Restaurants"
            title={
              <>
                Pull up a chair <em className="italic text-gold">anywhere.</em>
              </>
            }
            description="Every restaurant keeps its own menu, prices and allergen details. Pick one, or scan the QR code at your table."
          />
          <Reveal delay={0.1} className="shrink-0">
            <ButtonLink href="/scan" variant="secondary">
              <QrCode className="size-4" aria-hidden />
              I have a table code
            </ButtonLink>
          </Reveal>
        </div>

        <div className="mt-14">
          <Suspense fallback={<RestaurantGridFallback />}>
            <RestaurantGrid />
          </Suspense>
        </div>
      </Container>
    </section>
  );
}

async function RestaurantGrid() {
  let restaurants;

  try {
    restaurants = await getRestaurantSummaries();
  } catch (error) {
    const unreachable = error instanceof ApiError && error.isUnreachable;
    return (
      <StatusPanel
        tone="error"
        title={unreachable ? "The menu service is offline" : "Restaurants couldn't be loaded"}
        description={
          unreachable ? <BackendOfflineHint /> : "Something went wrong while loading restaurants. Please try again shortly."
        }
      />
    );
  }

  if (restaurants.length === 0) {
    return (
      <StatusPanel
        title="No restaurants yet"
        description="Add menu items to backend/data/menu.json and they'll appear here."
      />
    );
  }

  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {restaurants.map((restaurant, index) => (
        <Reveal key={restaurant.restaurant_id} delay={index * 0.08}>
          <RestaurantCard restaurant={restaurant} index={index} />
        </Reveal>
      ))}
    </div>
  );
}

function RestaurantGridFallback() {
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Loading restaurants">
      <RestaurantCardSkeleton />
      <RestaurantCardSkeleton />
    </div>
  );
}
