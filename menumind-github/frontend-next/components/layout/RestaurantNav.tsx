"use client";

import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { LogoMark } from "@/components/brand/Logo";
import { useCart } from "@/components/order/CartProvider";
import { Container } from "@/components/ui/Container";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useTableNumber } from "@/hooks/useTableNumber";
import { RESTAURANT_SECTIONS, restaurantHref, type RestaurantSection } from "@/lib/navigation";
import { cn } from "@/lib/utils";

function useActiveKey(restaurantId: string) {
  const pathname = usePathname();
  const base = restaurantHref(restaurantId);
  const active = RESTAURANT_SECTIONS.filter((s) => s.path).find((s) =>
    [s.path, ...(s.alsoMatches ?? [])].some((p) => pathname.startsWith(base + p)),
  );
  return active?.key ?? "overview";
}

/** Restaurant-scoped navigation: top bar on desktop, bottom tab bar on mobile. */
export function RestaurantNav({
  restaurantId,
  restaurantName,
}: {
  restaurantId: string;
  restaurantName: string;
}) {
  const activeKey = useActiveKey(restaurantId);
  const table = useTableNumber(restaurantId);

  return (
    <>
      <header className="glass sticky top-0 z-40 !bg-surface/[0.97]">
        <Container className="flex h-16 items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/#restaurants"
              aria-label="Back to all restaurants"
              className="group relative grid size-9 shrink-0 place-items-center rounded-full transition-colors hover:bg-ink/5"
            >
              <LogoMark className="transition-opacity group-hover:opacity-0" />
              <ArrowLeft className="absolute size-4 text-gold opacity-0 transition-opacity group-hover:opacity-100" />
            </Link>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-faint">
                You&apos;re at
                {table && <span className="ml-2 rounded-full bg-gold/15 px-2 py-0.5 text-gold">Table {table}</span>}
              </p>
              <p className="truncate font-display text-xl leading-tight text-ink">{restaurantName}</p>
            </div>
          </div>

          <nav aria-label="Restaurant" className="hidden items-center gap-1 md:flex">
            {RESTAURANT_SECTIONS.map((section) => (
              <NavItem
                key={section.key}
                section={section}
                restaurantId={restaurantId}
                active={section.key === activeKey}
                layout="desktop"
              />
            ))}
            <ThemeToggle className="ml-1" />
          </nav>
          <ThemeToggle className="md:hidden" />
        </Container>
      </header>

      <nav
        aria-label="Restaurant"
        className="glass fixed inset-x-3 bottom-3 z-40 !bg-surface-2/95 grid grid-cols-4 rounded-2xl p-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] md:hidden"
      >
        {RESTAURANT_SECTIONS.map((section) => (
          <NavItem
            key={section.key}
            section={section}
            restaurantId={restaurantId}
            active={section.key === activeKey}
            layout="mobile"
          />
        ))}
      </nav>
    </>
  );
}

function NavItem({
  section,
  restaurantId,
  active,
  layout,
}: {
  section: RestaurantSection;
  restaurantId: string;
  active: boolean;
  layout: "desktop" | "mobile";
}) {
  const Icon = section.icon;
  const isMobile = layout === "mobile";
  const cart = useCart();
  const badge = section.key === "order" && cart.ready && cart.count > 0 ? cart.count : null;

  const content = (
    <>
      {active && (
        <motion.span
          layoutId={`restaurant-nav-pill-${layout}`}
          className="absolute inset-0 rounded-full bg-ink/[0.07]"
          style={{ borderRadius: isMobile ? 12 : 999 }}
          transition={{ type: "spring", stiffness: 380, damping: 32 }}
        />
      )}
      <span className="relative">
        <Icon className={cn("size-4", active && "text-gold")} aria-hidden />
        {badge !== null && (
          <motion.span
            key={badge}
            initial={{ scale: 0.6 }}
            animate={{ scale: 1 }}
            className="absolute -right-2.5 -top-2 grid min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold leading-4 text-bg"
          >
            {badge}
            <span className="sr-only"> items in your order</span>
          </motion.span>
        )}
      </span>
      <span className="relative">{section.label}</span>
      {!section.available && (
        <span
          className={cn(
            "relative rounded-full bg-ink/[0.06] font-semibold uppercase tracking-wider text-ink-faint",
            isMobile ? "absolute -top-0.5 right-1 px-1 text-[8px]" : "px-1.5 py-0.5 text-[9px]",
          )}
        >
          Soon
        </span>
      )}
    </>
  );

  const className = cn(
    "relative flex items-center justify-center gap-2 text-sm transition-colors",
    isMobile ? "flex-col gap-1 rounded-xl py-2 text-[11px]" : "rounded-full px-4 py-2",
    active ? "text-ink" : "text-ink-muted",
  );

  if (!section.available) {
    return (
      <span
        aria-disabled="true"
        title={`${section.label} is coming soon`}
        className={cn(className, "cursor-not-allowed opacity-60")}
      >
        {content}
      </span>
    );
  }

  return (
    <Link
      href={restaurantHref(restaurantId, section.path)}
      aria-current={active ? "page" : undefined}
      className={cn(className, !active && "hover:text-ink")}
    >
      {content}
    </Link>
  );
}
