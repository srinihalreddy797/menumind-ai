"use client";

import { Plus } from "lucide-react";

import { useCart } from "@/components/order/CartProvider";
import { QuantityStepper } from "@/components/order/QuantityStepper";
import type { Dish } from "@/lib/types";
import { cn } from "@/lib/utils";

/** "Add" button that turns into a quantity stepper once the dish is in the order. */
export function AddToOrderButton({
  dish,
  size = "sm",
  className,
}: {
  dish: Pick<Dish, "dish_id" | "name" | "price">;
  size?: "sm" | "md";
  className?: string;
}) {
  const cart = useCart();
  const quantity = cart.quantityOf(dish.dish_id);

  if (typeof dish.price !== "number") {
    return <span className={cn("text-xs text-ink-faint", className)}>Ask staff to order</span>;
  }

  if (cart.ready && quantity > 0) {
    return (
      <QuantityStepper
        quantity={quantity}
        label={dish.name}
        size={size}
        className={className}
        onChange={(q) => cart.dispatch({ type: "set", dishId: dish.dish_id, quantity: q })}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => cart.dispatch({ type: "add", dish })}
      disabled={!cart.ready}
      aria-label={`Add ${dish.name} to your order`}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-full bg-gold font-semibold text-bg transition-colors hover:bg-gold-soft disabled:opacity-50",
        size === "sm" ? "h-10 px-4 text-[13px]" : "h-12 px-6 text-sm",
        className,
      )}
    >
      <Plus className="size-4" aria-hidden />
      {size === "sm" ? "Add" : "Add to order"}
    </button>
  );
}
