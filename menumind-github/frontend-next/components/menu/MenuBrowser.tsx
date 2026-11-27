"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Search, Sparkles, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import { StatusPanel } from "@/components/feedback/StatusPanel";
import { DietMarker } from "@/components/menu/DietMarker";
import { DishCard } from "@/components/menu/DishCard";
import { Button, ButtonLink } from "@/components/ui/Button";
import { groupByCategory, SPICE_LABEL } from "@/lib/menu";
import {
  activeFilterCount,
  EMPTY_FILTERS,
  filterDishes,
  filtersToSearch,
  menuFacets,
  type MenuFilters,
} from "@/lib/menuFilters";
import { restaurantHref } from "@/lib/navigation";
import type { Dish } from "@/lib/types";
import { cn } from "@/lib/utils";

export function MenuBrowser({
  items,
  restaurantId,
  initialFilters,
}: {
  items: Dish[];
  restaurantId: string;
  initialFilters: MenuFilters;
}) {
  const pathname = usePathname();
  const [filters, setFilters] = useState<MenuFilters>(initialFilters);
  const facets = useMemo(() => menuFacets(items), [items]);
  const results = useMemo(() => filterDishes(items, filters), [items, filters]);
  const activeCount = activeFilterCount(filters);

  // Keep the URL shareable without adding history entries on every keystroke.
  useEffect(() => {
    window.history.replaceState(null, "", `${pathname}${filtersToSearch(filters)}`);
  }, [filters, pathname]);

  const update = (patch: Partial<MenuFilters>) => setFilters((f) => ({ ...f, ...patch }));
  const toggleAvoid = (allergen: string) =>
    setFilters((f) => ({
      ...f,
      avoid: f.avoid.includes(allergen) ? f.avoid.filter((a) => a !== allergen) : [...f.avoid, allergen],
    }));

  // Category sections only help on larger menus; small menus read better as one grid.
  const grouped = !filters.category && !filters.query.trim() && results.length >= 8;
  const sections = grouped ? groupByCategory(results) : [{ category: "", dishes: results }];

  return (
    <div>
      {/* Search + filters */}
      <div className="flex flex-col gap-4">
        <label className="flex items-center gap-3 rounded-full bg-surface-2 px-5 transition-shadow focus-within:shadow-[0_0_0_1.5px_var(--color-gold)]">
          <Search className="size-4 shrink-0 text-ink-faint" aria-hidden />
          <span className="sr-only">Search the menu</span>
          <input
            type="search"
            value={filters.query}
            onChange={(e) => update({ query: e.target.value.slice(0, 80) })}
            placeholder="Search dishes or ingredients…"
            className="h-12 min-w-0 flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink-faint focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {filters.query && (
            <button
              type="button"
              onClick={() => update({ query: "" })}
              aria-label="Clear search"
              className="grid size-7 place-items-center rounded-full text-ink-faint hover:bg-white/5 hover:text-ink"
            >
              <X className="size-4" />
            </button>
          )}
        </label>

        <ChipRow label="Category">
          <Chip active={!filters.category} onClick={() => update({ category: null })}>
            All
          </Chip>
          {facets.categories.map((c) => (
            <Chip key={c} active={filters.category === c} onClick={() => update({ category: filters.category === c ? null : c })}>
              {c}
            </Chip>
          ))}
        </ChipRow>

        <ChipRow label="Preferences">
          {facets.hasVeg && facets.hasNonVeg && (
            <>
              <Chip active={filters.diet === "veg"} onClick={() => update({ diet: filters.diet === "veg" ? "all" : "veg" })}>
                <DietMarker kind="veg" className="size-3.5" /> Veg
              </Chip>
              <Chip
                active={filters.diet === "non-veg"}
                onClick={() => update({ diet: filters.diet === "non-veg" ? "all" : "non-veg" })}
              >
                <DietMarker kind="non-veg" className="size-3.5" /> Non-veg
              </Chip>
              <Divider />
            </>
          )}
          {facets.spiceBands.map((band) => (
            <Chip key={band} active={filters.spice === band} onClick={() => update({ spice: filters.spice === band ? null : band })}>
              {SPICE_LABEL[band]}
            </Chip>
          ))}
          {facets.allergens.length > 0 && <Divider />}
          {facets.allergens.map((allergen) => (
            <Chip key={allergen} active={filters.avoid.includes(allergen)} onClick={() => toggleAvoid(allergen)}>
              No {allergen}
            </Chip>
          ))}
        </ChipRow>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-ink-faint">
          <p aria-live="polite">
            {results.length} of {items.length} dishes
            {filters.avoid.length > 0 && " · Allergen filters use menu data and can't rule out cross-contamination."}
          </p>
          {activeCount > 0 && (
            <button type="button" onClick={() => setFilters(EMPTY_FILTERS)} className="text-gold hover:underline">
              Clear {activeCount > 1 ? `all ${activeCount} filters` : "filter"}
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {results.length === 0 ? (
        <StatusPanel
          className="mt-10"
          title="No dishes match"
          description="Try removing a filter, or describe what you want and MenuMind will look for you."
        >
          <Button variant="secondary" onClick={() => setFilters(EMPTY_FILTERS)}>
            Clear filters
          </Button>
          <ButtonLink href={restaurantHref(restaurantId, "/chat")}>
            <Sparkles className="size-4" aria-hidden />
            Ask MenuMind
          </ButtonLink>
        </StatusPanel>
      ) : (
        <div className="mt-10 flex flex-col gap-14">
          {sections.map((section) => (
            <section key={section.category || "results"} aria-label={section.category || "Results"}>
              {section.category && (
                <h2 className="mb-5 flex items-baseline gap-3 font-display text-3xl text-ink">
                  {section.category}
                  <span className="text-sm text-ink-faint">{section.dishes.length}</span>
                </h2>
              )}
              <motion.ul layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <AnimatePresence mode="popLayout" initial={false}>
                  {section.dishes.map((dish) => (
                    <motion.li
                      key={dish.dish_id}
                      layout
                      initial={{ opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <DishCard dish={dish} />
                    </motion.li>
                  ))}
                </AnimatePresence>
              </motion.ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function ChipRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
      {children}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-[13px] transition-colors duration-200",
        active ? "bg-gold text-bg" : "bg-white/[0.05] text-ink-muted hover:bg-white/[0.09] hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span aria-hidden className="mx-1 w-px shrink-0 self-stretch bg-line" />;
}
