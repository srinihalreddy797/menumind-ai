"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Menu, QrCode, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Logo } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#assistant", label: "Assistant" },
  { href: "/#restaurants", label: "Restaurants" },
];

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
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
    <header className="fixed inset-x-0 top-0 z-50">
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

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-full px-4 py-2 text-sm text-ink-muted transition-colors hover:text-ink"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ButtonLink href="/scan" size="sm" className="hidden sm:inline-flex">
              <QrCode className="size-4" aria-hidden />
              Scan table QR
            </ButtonLink>
            <button
              type="button"
              className="grid size-10 place-items-center rounded-full text-ink transition-colors hover:bg-white/5 md:hidden"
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
                    className="rounded-xl px-3 py-3 font-display text-2xl text-ink transition-colors hover:bg-white/5"
                  >
                    {link.label}
                  </Link>
                ))}
                <ButtonLink href="/scan" className="mt-3" onClick={() => setOpen(false)}>
                  <QrCode className="size-4" aria-hidden />
                  Scan table QR
                </ButtonLink>
              </Container>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
