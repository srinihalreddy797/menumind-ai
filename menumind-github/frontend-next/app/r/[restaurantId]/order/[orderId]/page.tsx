import { BookOpen, CircleCheck, Info, MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LocalTime } from "@/components/order/LocalTime";
import { Reveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ApiError } from "@/lib/api/client";
import { fetchOrder } from "@/lib/api/orders";
import { restaurantHref } from "@/lib/navigation";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Order recorded", robots: { index: false } };

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ restaurantId: string; orderId: string }>;
}) {
  const { restaurantId, orderId } = await params;

  let order;
  try {
    order = await fetchOrder(decodeURIComponent(orderId));
  } catch (error) {
    if (error instanceof ApiError && error.isNotFound) notFound();
    throw error;
  }
  if (order.restaurant_id !== restaurantId) notFound();

  return (
    <main id="main" className="relative">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[30rem] w-[50rem] -translate-x-1/2 rounded-full bg-champagne/30 blur-[140px]"
      />
      <Container className="max-w-2xl pb-20 pt-12 sm:pt-16">
        <Reveal trigger="load" className="text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-veg/15 text-veg">
            <CircleCheck className="size-8" aria-hidden />
          </span>
          <p className="eyebrow mt-6">Order recorded</p>
          {/* Sans + tabular figures: staff must read this ID exactly (serif old-style numerals blur 5/S, 0/O). */}
          <h1 className="mt-3 font-sans text-4xl font-semibold tracking-[0.08em] tabular-nums text-ink sm:text-5xl">
            <span className="sr-only">Order </span>
            {order.order_id}
          </h1>
          <p className="mt-3 text-ink-muted">
            {order.restaurant_name}
            {order.table && <> · Table {order.table}</>} · <LocalTime iso={order.created_at} />
          </p>
        </Reveal>

        <Reveal trigger="load" delay={0.08}>
          <div className="mt-8 flex gap-3 rounded-2xl bg-amber/10 p-4 text-sm text-ink">
            <Info className="mt-0.5 size-4 shrink-0 text-amber" aria-hidden />
            <p>
              <strong className="font-semibold">Show this screen to your server.</strong>{" "}
              MenuMind has saved your order, but it isn&apos;t sent to the kitchen or paid for here yet.
            </p>
          </div>

          <section aria-label="Order details" className="surface mt-6 rounded-[2rem] p-6 sm:p-8">
            <ul className="flex flex-col">
              {order.items.map((item) => (
                <li
                  key={item.dish_id}
                  className="flex items-baseline gap-4 py-3 [&:not(:last-child)]:shadow-[0_1px_0_var(--color-line)]"
                >
                  <span className="w-8 shrink-0 font-semibold tabular-nums text-amber">{item.quantity}×</span>
                  <span className="flex-1 text-ink">{item.name}</span>
                  <span className="tabular-nums text-ink-muted">{formatPrice(item.line_total)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-baseline justify-between pt-4 shadow-[0_-1px_0_var(--color-line)]">
              <span className="text-ink">
                Subtotal <span className="text-sm text-ink-faint">· {order.item_count} items</span>
              </span>
              <span className="font-display text-3xl tabular-nums text-gold">{formatPrice(order.subtotal)}</span>
            </div>
            <p className="mt-1 text-right text-xs text-ink-faint">Taxes and service charges, if any, are added by the restaurant.</p>
            {order.note && (
              <p className="mt-6 rounded-2xl bg-ink/[0.04] p-4 text-sm text-ink-muted">
                <span className="text-ink-faint">Your note: </span>
                {order.note}
              </p>
            )}
          </section>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink href={restaurantHref(restaurantId, "/menu")} variant="secondary">
              <BookOpen className="size-4" aria-hidden />
              Back to the menu
            </ButtonLink>
            <ButtonLink href={restaurantHref(restaurantId, "/chat")} variant="ghost">
              <MessageCircle className="size-4" aria-hidden />
              Ask MenuMind
            </ButtonLink>
          </div>
        </Reveal>
      </Container>
    </main>
  );
}
