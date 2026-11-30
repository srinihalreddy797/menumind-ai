"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ScanQrIcon } from "@/components/ui/ScanQrIcon";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/#discover", label: "Discover" },
  { href: "/#restaurants", label: "Restaurants" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#assistant", label: "AI Assistant" },
];
/** Extra destinations in the full-screen menu (small screens). */
const MORE = [
  { href: "/scan", label: "Scan table QR" },
  { href: "/about", label: "About MenuMind" },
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

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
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
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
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
      <div
        className={cn(
          "transition-[background-color,backdrop-filter,box-shadow] duration-500",
          scrolled || open ? "glass" : "bg-transparent",
        )}
      >
        <Container className="flex h-18 items-center justify-between gap-6">
          <Link href="/" aria-label="MenuMind AI home" onClick={() => setOpen(false)}>
            <Logo />
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            {LINKS.map((link) => {
              const page = !link.href.includes("#") && pathname === link.href;
              const current = page || active === link.href.split("#")[1];
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={page ? "page" : current ? "location" : undefined}
                  className={cn(
                    "group relative whitespace-nowrap px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors duration-300",
                    current ? "text-ink" : "text-ink-muted hover:text-ink",
                  )}
                >
                  {link.label}
                  <span
                    aria-hidden
                    className={cn(
                      "absolute inset-x-4 bottom-0.5 h-px origin-left transition-[transform,background-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
                      current ? "scale-x-100 bg-gold" : "scale-x-0 bg-ink/40 group-hover:scale-x-100 group-focus-visible:scale-x-100",
                    )}
                  />
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <ButtonLink href="/#restaurants" size="sm" className="group hidden whitespace-nowrap sm:inline-flex lg:hidden xl:inline-flex">
              Explore MenuMind
              <ArrowUpRight className="size-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
            </ButtonLink>
            <button
              type="button"
              className="grid size-10 place-items-center rounded-full text-ink transition-colors hover:bg-ink/5 lg:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-nav"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </Container>

        {/* Small screens: a full-screen burgundy menu with oversized links that rise in one by one. */}
        <AnimatePresence>
          {open && (
            <motion.nav
              id="mobile-nav"
              aria-label="Mobile"
              initial={{ clipPath: "inset(0 0 100% 0)" }}
              animate={{ clipPath: "inset(0 0 0% 0)" }}
              exit={{ clipPath: "inset(0 0 100% 0)" }}
              transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
              className="fixed inset-x-0 bottom-0 top-18 overflow-y-auto bg-wine-deep text-cream lg:hidden"
            >
              <Container className="flex min-h-full flex-col justify-between gap-12 pb-10 pt-8">
                <ol className="flex flex-col">
                  {LINKS.map((link, i) => (
                    <motion.li
                      key={link.href}
                      initial={{ opacity: 0, y: 28 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.6, delay: 0.18 + i * 0.07, ease: [0.16, 1, 0.3, 1] }}
                      className="border-b border-cream/15"
                    >
                      <Link
                        href={link.href}
                        onClick={() => setOpen(false)}
                        aria-current={active === link.href.split("#")[1] ? "location" : undefined}
                        className="flex items-baseline gap-4 py-4 font-editorial text-[clamp(2.1rem,9vw,3.4rem)] uppercase leading-none tracking-[-0.02em] transition-colors hover:text-champagne aria-[current]:text-champagne"
                      >
                        <span className="font-display text-base normal-case italic text-champagne">{String(i + 1).padStart(2, "0")}</span>
                        {link.label}
                      </Link>
                    </motion.li>
                  ))}
                </ol>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.5 }}
                  className="flex flex-wrap gap-x-8 gap-y-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-cream/80"
                >
                  {MORE.map((link) => (
                    <Link key={link.href} href={link.href} onClick={() => setOpen(false)} className="flex items-center gap-2 py-2 hover:text-cream">
                      {link.href === "/scan" && <ScanQrIcon />}
                      {link.label}
                    </Link>
                  ))}
                </motion.div>
              </Container>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
