import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { LostPage } from "@/components/feedback/LostPage";
import { BackendOfflineHint } from "@/components/feedback/StatusPanel";
import { RestaurantNav } from "@/components/layout/RestaurantNav";
import { CartProvider } from "@/components/order/CartProvider";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ApiError } from "@/lib/api/client";
import { getRestaurantMenu } from "@/lib/data/restaurants";

type Params = Promise<{ restaurantId: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { restaurantId } = await params;
  try {
    const menu = await getRestaurantMenu(restaurantId);
    return {
      title: menu.restaurant_name,
      description: `Explore ${menu.restaurant_name}'s menu and ask MenuMind about any dish.`,
    };
  } catch {
    return { title: "Restaurant" };
  }
}

export default async function RestaurantLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Params;
}) {
  const { restaurantId } = await params;

  let menu;
  try {
    menu = await getRestaurantMenu(restaurantId);
  } catch (error) {
    if (error instanceof ApiError && error.isNotFound) notFound();

    const unreachable = error instanceof ApiError && error.isUnreachable;
    return (
      <main id="main" className="grid min-h-[100svh] place-items-center py-16">
        <Container>
          <LostPage
            steam
            eyebrow={unreachable ? "The kitchen is waking up" : "A small kitchen mishap"}
            title={
              unreachable ? (
                <>
                  The menu is <em className="font-normal italic text-gold">warming up.</em>
                </>
              ) : (
                <>
                  This menu couldn&apos;t be <em className="font-normal italic text-gold">loaded.</em>
                </>
              )
            }
            actions={
              <>
                <ButtonLink href={`/r/${encodeURIComponent(restaurantId)}`}>Try again</ButtonLink>
                <ButtonLink href="/" variant="secondary">
                  Back to home
                </ButtonLink>
              </>
            }
          >
            {unreachable ? (
              <>
                The free server sleeps when nobody is using it and takes about a minute to wake. Try again shortly. Running
                locally? <BackendOfflineHint />
              </>
            ) : (
              "Please try again in a moment."
            )}
          </LostPage>
        </Container>
      </main>
    );
  }

  return (
    <CartProvider restaurantId={menu.restaurant_id}>
      <div className="min-h-[100svh] pb-28 md:pb-0">
        <RestaurantNav restaurantId={menu.restaurant_id} restaurantName={menu.restaurant_name} />
        {children}
      </div>
    </CartProvider>
  );
}
