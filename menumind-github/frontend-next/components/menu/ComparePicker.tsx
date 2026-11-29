"use client";

import { usePathname, useRouter } from "next/navigation";

/** Two dish dropdowns; changing either updates the URL (?a=&b=) so a comparison can be shared. */
export function ComparePicker({ options, a, b }: { options: Array<{ id: string; name: string }>; a: string; b: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const go = (nextA: string, nextB: string) => {
    const params = new URLSearchParams();
    if (nextA) params.set("a", nextA);
    if (nextB) params.set("b", nextB);
    router.replace(`${pathname}?${params}`, { scroll: false });
  };
  const select = (value: string, onChange: (v: string) => void, label: string) => (
    <label className="flex min-w-0 flex-1 flex-col gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-ink-faint">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-12 rounded-full bg-surface-2 px-4 font-display text-lg normal-case tracking-normal text-ink focus:outline-none focus-visible:shadow-[0_0_0_1.5px_var(--color-gold)]"
      >
        <option value="">Choose a dish…</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
      {select(a, (v) => go(v, b), "First dish")}
      <span aria-hidden className="hidden pb-3 font-display text-2xl italic text-gold sm:block">
        vs
      </span>
      {select(b, (v) => go(a, v), "Second dish")}
    </div>
  );
}
