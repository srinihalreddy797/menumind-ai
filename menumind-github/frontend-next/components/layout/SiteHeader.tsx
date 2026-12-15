"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ScanQrIcon } from "@/components/ui/ScanQrIcon";
import { cn } from "@/lib/utils";

// Same order as the page.
const LINKS = [
  { href: "/#assistant", label: "Assistant" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#restaurants", label: "Restaurants" },
  { href: "/about", label: "About" },
];

/** Which home-page section is currently under the reading line (null when none / not on home). */
function useActiveSection(enabled: boolean) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) return setActive(null);
    const ids = LINKS.map((l) => l.href.split("#")[1]).filter((id): id is string => Boolean(id));
    const sections = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id));
        setActive(ids.find((id) => visible.has(id)) ?? null);
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [enabled]);
  return active;
}

/** `solid`: show the cream capsule even at the top (for pages that open on a coloured section). */
export function SiteHeader({ solid = false }: { solid?: boolean } = {}) {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const capsule = solid || scrolled || open;
  const headerRef = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const active = useActiveSection(pathname === "/");

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      // Tuck the bar away while reading down; bring it back on any upward scroll.
      if (Math.abs(y - lastY) > 6) {
        const focusInside = headerRef.current?.contains(document.activeElement);
        setHidden(y > lastY && y > 520 && !focusInside);
        lastY = y;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      ref={headerRef}
      onFocus={() => setHidden(false)}
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
        hidden && !open && "-translate-y-full",
      )}
    >
      {/* At the top of the page the bar is transparent; once scrolled (or with the menu open) it
          floats as a solid cream capsule just below the top edge (.hdr-capsule in globals.css). */}
      <div className={cn("transition-[padding] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]", capsule && "px-3 pt-3 sm:px-6")}>
      <div
        className={cn(
          "mx-auto max-w-6xl rounded-[2rem] transition-[background-color,box-shadow] duration-500",
          capsule ? "hdr-capsule" : "bg-transparent",
        )}
      >
        <Container className={cn("flex items-center justify-between gap-6 transition-[height,padding] duration-500", capsule ? "h-15 px-3 sm:px-3" : "h-18")}>
          <Link href="/" aria-label="MenuMind AI home" onClick={() => setOpen(false)}>
            <Logo />
          </Link>

          <nav aria-label="Primary" className="hidden items-center md:flex lg:gap-1">
            {LINKS.map((link) => {
              const page = !link.href.includes("#") && pathname === link.href;
              const current = page || active === link.href.split("#")[1];
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={page ? "page" : current ? "location" : undefined}
                  className={cn(
                    "group relative whitespace-nowrap rounded-full px-3 py-2 text-sm transition-colors duration-300 lg:px-4",
                    current ? "text-ink" : "text-ink-muted hover:text-ink",
                  )}
                >
                  {link.label}
                  <span
                    aria-hidden
                    className={cn(
                      "absolute inset-x-3 bottom-0.5 h-px origin-center rounded-full transition-[transform,background-color] duration-300 ease-out lg:inset-x-4",
                      current ? "scale-x-100 bg-gold" : "scale-x-0 bg-ink/40 group-hover:scale-x-100 group-focus-visible:scale-x-100",
                    )}
                  />
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            {/* Tablet widths (md..lg) show the nav too, so the button shrinks to its icon to fit. */}
            <ButtonLink href="/scan" size="sm" aria-label="Scan table QR" className="hdr-cta group hidden whitespace-nowrap sm:inline-flex md:max-lg:px-3">
              <ScanQrIcon />
              <span className="md:max-lg:sr-only">Scan table QR</span>
            </ButtonLink>
            <button
              type="button"
              className="grid size-10 place-items-center rounded-full text-ink transition-colors hover:bg-ink/5 md:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-nav"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </Container>

        <AnimatePresence>
          {open && (
            <motion.nav
              id="mobile-nav"
              aria-label="Mobile"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden md:hidden"
            >
              <Container className="flex flex-col gap-1 pb-6 pt-2">
                {LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    aria-current={active === link.href.split("#")[1] ? "location" : undefined}
                    className="rounded-xl px-3 py-3 font-display text-2xl text-ink transition-colors hover:bg-ink/5 aria-[current]:text-gold"
                  >
                    {link.label}
                  </Link>
                ))}
                <ButtonLink href="/scan" className="hdr-cta group mt-3" onClick={() => setOpen(false)}>
                  <ScanQrIcon />
                  Scan table QR
                </ButtonLink>
              </Container>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
      </div>
    </header>
  );
}
