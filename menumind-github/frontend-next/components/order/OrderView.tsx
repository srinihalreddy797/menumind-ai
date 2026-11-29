"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, CircleAlert, Info, LoaderCircle, Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";

import { StatusPanel } from "@/components/feedback/StatusPanel";
import { DietMarker } from "@/components/menu/DietMarker";
import { useCart } from "@/components/order/CartProvider";
import { QuantityStepper } from "@/components/order/QuantityStepper";
import { Button, ButtonLink } from "@/components/ui/Button";
import { useTableNumber } from "@/hooks/useTableNumber";
import { describeOrderError, placeOrder } from "@/lib/api/orders";
import { dietKind } from "@/lib/menu";
import { restaurantHref } from "@/lib/navigation";
import { cleanTable } from "@/lib/qr";
import type { Dish } from "@/lib/types";
import { splitBill } from "@/lib/split";
import { formatPrice } from "@/lib/utils";

const NOTE_MAX = 300;

export function OrderView({ restaurantId, menu }: { restaurantId: string; menu: Dish[] }) {
  const router = useRouter();
  const cart = useCart();
  const scannedTable = useTableNumber(restaurantId);
  const [table, setTable] = useState("");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [people, setPeople] = useState(1);

  useEffect(() => {
    if (scannedTable) setTable((current) => current || scannedTable);
  }, [scannedTable]);

  // Re-read every line against the current menu: prices may have changed or a dish been removed.
  const byId = useMemo(() => new Map(menu.map((d) => [d.dish_id, d])), [menu]);
  const lines = cart.lines.map((line) => ({ line, dish: byId.get(line.dish_id) ?? null }));
  const unavailable = lines.filter((l) => !l.dish || typeof l.dish.price !== "number");
  const orderable = lines.filter((l) => l.dish && typeof l.dish.price === "number");
  const subtotal = orderable.reduce((sum, { line, dish }) => sum + dish!.price! * line.quantity, 0);
  const count = orderable.reduce((sum, { line }) => sum + line.quantity, 0);
  const tableValue = table.trim();
  const tableInvalid = tableValue !== "" && cleanTable(tableValue) === null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending || !orderable.length || unavailable.length || tableInvalid) return;
    setPending(true);
    setError(null);
    try {
      const order = await placeOrder({
        restaurantId,
        items: orderable.map(({ line }) => ({ dish_id: line.dish_id, quantity: line.quantity })),
        table: tableValue || null,
        note: note.trim() || null,
      });
      cart.dispatch({ type: "clear" });
      router.push(restaurantHref(restaurantId, `/order/${encodeURIComponent(order.order_id)}`));
    } catch (caught) {
      setError(describeOrderError(caught));
      setPending(false);
    }
  }

  if (!cart.ready) {
    return (
      <div className="grid gap-4" aria-hidden>
        <div className="skeleton h-24 rounded-card" />
        <div className="skeleton h-24 rounded-card" />
      </div>
    );
  }

  if (!cart.lines.length) {
    return (
      <StatusPanel title="Your order is empty" description="Add dishes from the menu and they'll appear here.">
        <ButtonLink href={restaurantHref(restaurantId, "/menu")}>
          <BookOpen className="size-4" aria-hidden />
          Browse the menu
        </ButtonLink>
      </StatusPanel>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:items-start">
      <section aria-label="Dishes in your order">
        <ul className="flex flex-col gap-3">
          <AnimatePresence initial={false}>
            {lines.map(({ line, dish }) => (
              <motion.li
                key={line.dish_id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="surface flex flex-wrap items-center gap-4 rounded-card p-4 sm:flex-nowrap sm:p-5"
              >
                {dish && <DietMarker kind={dietKind(dish)} />}
                <div className="min-w-0 flex-1">
                  {dish ? (
                    <Link
                      href={restaurantHref(restaurantId, `/dish/${encodeURIComponent(dish.dish_id)}`)}
                      className="font-display text-xl text-ink hover:text-gold"
                    >
                      {dish.name}
                    </Link>
                  ) : (
                    <p className="font-display text-xl text-ink-muted line-through">{line.name}</p>
                  )}
                  <p className="mt-0.5 text-xs text-ink-faint">
                    {dish && typeof dish.price === "number"
                      ? `${formatPrice(dish.price)} each`
                      : "No longer available. Please remove it."}
                  </p>
                </div>
                <QuantityStepper
                  quantity={line.quantity}
                  label={line.name}
                  size="sm"
                  onChange={(q) => cart.dispatch({ type: "set", dishId: line.dish_id, quantity: q })}
                />
                <span className="w-20 text-right font-display text-xl tabular-nums text-gold">
                  {dish && typeof dish.price === "number" ? formatPrice(dish.price * line.quantity) : "—"}
                </span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        <Link
          href={restaurantHref(restaurantId, "/menu")}
          className="mt-5 inline-flex items-center gap-2 text-sm text-gold underline-offset-4 hover:underline"
        >
          <BookOpen className="size-4" aria-hidden />
          Add more dishes
        </Link>
      </section>

      <aside className="glass flex flex-col gap-6 rounded-[2rem] p-6 sm:p-7 lg:sticky lg:top-24">
        <h2 className="font-display text-3xl text-ink">Summary</h2>

        <label className="flex flex-col gap-2 text-sm text-ink">
          Table number <span className="text-xs text-ink-faint">(optional)</span>
          <input
            value={table}
            onChange={(e) => setTable(e.target.value.slice(0, 8))}
            placeholder="e.g. 7"
            aria-invalid={tableInvalid}
            className="h-11 rounded-full bg-surface-2 px-4 text-ink placeholder:text-ink-faint focus:outline-none focus-visible:shadow-[0_0_0_1.5px_var(--color-gold)] aria-[invalid=true]:shadow-[0_0_0_1.5px_var(--color-danger)]"
          />
          {tableInvalid && <span className="text-xs text-danger">Use letters, numbers and dashes only.</span>}
        </label>

        <label className="flex flex-col gap-2 text-sm text-ink">
          <span className="flex justify-between">
            Note for the restaurant <span className="text-xs text-ink-faint">{note.length}/{NOTE_MAX}</span>
          </span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, NOTE_MAX))}
            rows={3}
            placeholder="Allergies, spice preference, timing…"
            className="resize-none rounded-2xl bg-surface-2 px-4 py-3 text-ink placeholder:text-ink-faint focus:outline-none focus-visible:shadow-[0_0_0_1.5px_var(--color-gold)]"
          />
        </label>

        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between text-ink-muted">
            <dt>Items</dt>
            <dd className="tabular-nums">{count}</dd>
          </div>
          <div className="flex items-baseline justify-between">
            <dt className="text-ink">Subtotal</dt>
            <dd className="font-display text-3xl tabular-nums text-gold">{formatPrice(subtotal)}</dd>
          </div>
          <p className="text-xs text-ink-faint">Taxes and service charges, if any, are added by the restaurant.</p>
        </dl>

        {/* Table split: worked out on this device only, from the menu prices above. */}
        <div className="rounded-2xl bg-surface-2/70 p-4">
          <div className="flex items-center justify-between gap-3 text-sm text-ink">
            <span>Split between</span>
            <span className="flex items-center gap-1 rounded-full bg-surface p-1 shadow-[0_0_0_1px_var(--color-line)]">
              <button
                type="button"
                onClick={() => setPeople((n) => Math.max(1, n - 1))}
                disabled={people <= 1}
                aria-label="One person fewer"
                className="grid size-8 place-items-center rounded-full text-ink transition-colors hover:bg-ink/5 disabled:opacity-30"
              >
                <Minus className="size-3.5" aria-hidden />
              </button>
              <span className="w-6 text-center text-sm font-semibold tabular-nums" aria-live="polite">
                {people}
                <span className="sr-only"> {people === 1 ? "person" : "people"}</span>
              </span>
              <button
                type="button"
                onClick={() => setPeople((n) => Math.min(20, n + 1))}
                disabled={people >= 20}
                aria-label="One more person"
                className="grid size-8 place-items-center rounded-full text-ink transition-colors hover:bg-ink/5 disabled:opacity-30"
              >
                <Plus className="size-3.5" aria-hidden />
              </button>
            </span>
          </div>
          {people > 1 && (
            <p className="mt-3 flex items-baseline justify-between text-sm text-ink-muted" aria-live="polite">
              {people} people
              <span>
                <span className="font-display text-2xl tabular-nums text-ink">{formatPrice(splitBill(subtotal, people))}</span> each
              </span>
            </p>
          )}
          <p className="mt-2 text-[11px] text-ink-faint">Rounded up to the rupee, before any taxes or service charge.</p>
        </div>

        {unavailable.length > 0 && (
          <p role="alert" className="flex gap-2 rounded-2xl bg-danger/10 p-3 text-sm text-ink">
            <CircleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
            Remove the dishes that are no longer available to continue.
          </p>
        )}
        {error && (
          <p role="alert" className="flex gap-2 rounded-2xl bg-danger/10 p-3 text-sm text-ink">
            <CircleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
            {error}
          </p>
        )}

        <Button type="submit" size="lg" disabled={pending || !orderable.length || unavailable.length > 0 || tableInvalid}>
          {pending && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
          {pending ? "Placing order…" : `Place order · ${formatPrice(subtotal)}`}
        </Button>
        <p className="flex gap-2 text-xs leading-relaxed text-ink-faint">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          MenuMind records your order and gives you an order number. It isn&apos;t sent to the kitchen or paid for
          here. Show the confirmation to your server.
        </p>
      </aside>
    </form>
  );
}
