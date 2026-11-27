"use client";

import { ArrowRight, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/Button";
import { ApiError } from "@/lib/api/client";
import { getRestaurant } from "@/lib/api/restaurants";
import { restaurantHref } from "@/lib/navigation";
import { parseScanTarget } from "@/lib/qr";
import { cn } from "@/lib/utils";

/** Manual fallback for the QR flow: parse a code, confirm it with the backend, then enter. */
export function TableCodeForm() {
  const router = useRouter();
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const target = parseScanTarget(value);
    if (!target) {
      setError(
        value.trim()
          ? "That doesn't look like a restaurant code. Codes look like restaurant_101."
          : "Enter the code printed with your table's QR.",
      );
      return;
    }

    setPending(true);
    setError(null);

    try {
      const restaurant = await getRestaurant(target.restaurantId);
      const table = target.table ? `?table=${encodeURIComponent(target.table)}` : "";
      router.push(`${restaurantHref(restaurant.restaurant_id)}${table}`);
    } catch (caught) {
      setPending(false);
      if (caught instanceof ApiError && caught.isNotFound) {
        setError("We couldn't find a restaurant with that code.");
      } else if (caught instanceof ApiError && caught.isUnreachable) {
        setError("Can't reach MenuMind right now. Check that the backend is running and try again.");
      } else {
        setError("Something went wrong. Please try again.");
      }
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="w-full">
      <label htmlFor={inputId} className="text-sm font-medium text-ink">
        Restaurant code
      </label>
      <div
        className={cn(
          "mt-3 flex items-center gap-2 rounded-full bg-surface-2 p-1.5 pl-5 transition-shadow focus-within:shadow-[0_0_0_2px_var(--color-gold)]",
          error && "shadow-[0_0_0_1.5px_var(--color-danger)]",
        )}
      >
        <input
          id={inputId}
          name="code"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          placeholder="e.g. restaurant_101"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : hintId}
          className="min-w-0 flex-1 bg-transparent py-2 text-ink placeholder:text-ink-faint focus:outline-none"
        />
        <Button type="submit" disabled={pending} aria-label="Open restaurant">
          {pending ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
          ) : (
            <ArrowRight className="size-4" aria-hidden />
          )}
          <span className="hidden sm:inline">{pending ? "Checking" : "Open menu"}</span>
        </Button>
      </div>
      {error ? (
        <p id={errorId} role="alert" className="mt-3 pl-5 text-sm text-danger">
          {error}
        </p>
      ) : (
        <p id={hintId} className="mt-3 pl-5 text-sm text-ink-faint">
          You can also paste the link from the QR code.
        </p>
      )}
    </form>
  );
}
