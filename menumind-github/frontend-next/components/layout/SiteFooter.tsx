import Link from "next/link";

import { CONTACT_URL } from "@/lib/config";

const EXPLORE = [
  { href: "/#discover", label: "Discover dishes" },
  { href: "/#restaurants", label: "Restaurants" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#assistant", label: "AI Assistant" },
];

const PROJECT = [
  { href: "/about", label: "About MenuMind" },
  { href: "/scan", label: "Scan a table QR" },
  { href: "/qr", label: "Print table QR codes" },
];

/** Deep wine footer: an oversized wordmark, the site's map, and the allergy note. */
export function SiteFooter() {
  return (
    <footer className="bg-wine-deep text-cream">
      <div className="mx-auto w-full max-w-7xl px-5 pb-10 pt-20 sm:px-8">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="font-editorial text-4xl uppercase leading-none tracking-[-0.03em]">MenuMind</p>
            <p className="mt-2 font-display text-xl italic text-champagne">Know your plate. Before your first bite.</p>
            <p className="mt-6 max-w-sm text-sm leading-relaxed text-cream/70">
              An AI dining companion whose answers come from each restaurant&apos;s own menu.
            </p>
          </div>
          <FooterList title="Explore" links={EXPLORE} className="md:col-span-3 md:col-start-7" />
          <div className="md:col-span-3">
            <FooterList title="Project" links={PROJECT} />
            {CONTACT_URL && (
              <p className="mt-6">
                <a href={CONTACT_URL} className="text-sm text-cream/80 underline-offset-4 transition-colors hover:text-champagne hover:underline">
                  Contact
                </a>
              </p>
            )}
          </div>
        </div>

        <p
          aria-hidden
          className="mt-20 select-none whitespace-nowrap font-editorial text-[clamp(3.5rem,15vw,13.5rem)] uppercase leading-[0.8] tracking-[-0.05em] text-cream/[0.07]"
        >
          MenuMind
        </p>

        <div className="mt-8 flex flex-col gap-4 border-t border-cream/15 pt-6 text-xs leading-relaxed text-cream/60 md:flex-row md:justify-between">
          <p className="max-w-xl">
            Allergen and ingredient details come from restaurant menu data and can&apos;t rule out cross-contamination.
            Please confirm with staff if you have a severe allergy.
          </p>
          <p>© {new Date().getFullYear()} MenuMind AI</p>
        </div>
      </div>
    </footer>
  );
}

function FooterList({ title, links, className }: { title: string; links: Array<{ href: string; label: string }>; className?: string }) {
  return (
    <nav aria-label={title} className={className}>
      <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-champagne">{title}</p>
      <ul className="mt-5 space-y-3">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="text-sm text-cream/80 transition-colors hover:text-cream">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
