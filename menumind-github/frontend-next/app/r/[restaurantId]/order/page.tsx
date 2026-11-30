import type { Metadata } from "next";

import { OrderView } from "@/components/order/OrderView";
import { Container } from "@/components/ui/Container";
import { getRestaurantMenu } from "@/lib/data/restaurants";

export const metadata: Metadata = { title: "Your order" };

export default async function OrderPage({ params }: { params: Promise<{ restaurantId: string }> }) {
  const { restaurantId } = await params;
  const menu = await getRestaurantMenu(restaurantId);

  return (
    <main id="main" className="relative">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 right-0 -z-10 h-[28rem] w-[44rem] rounded-full bg-champagne/30 blur-[140px]"
      />
      <Container className="pb-20 pt-12 sm:pt-16">
        <p className="eyebrow">Your order</p>
        <h1 className="mb-10 mt-3 font-display text-5xl font-medium leading-none tracking-tight text-ink sm:text-6xl">
          {menu.restaurant_name}
        </h1>
        <OrderView restaurantId={menu.restaurant_id} menu={menu.items} />
      </Container>
    </main>
  );
}
