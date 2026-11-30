import Link from "next/link";

import { Logo } from "@/components/brand/Logo";
import { Container } from "@/components/ui/Container";

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-surface/40 py-14">
      <Container className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-ink-muted">
            An AI dining companion whose answers come from each restaurant&apos;s own menu.
          </p>
        </div>
        <div className="max-w-md text-xs leading-relaxed text-ink-faint md:text-right">
          <p>
            Allergen and ingredient details come from restaurant menu data and can&apos;t rule out
            cross-contamination. Please confirm with staff if you have a severe allergy.
          </p>
          <p className="mt-3">
            Run a restaurant?{" "}
            <Link href="/qr" className="text-gold underline-offset-4 hover:underline">
              Print table QR codes
            </Link>
          </p>
          <p className="mt-3">
            <Link href="/about" className="text-gold underline-offset-4 hover:underline">
              How MenuMind works
            </Link>
          </p>
          <p className="mt-3">© {new Date().getFullYear()} MenuMind AI</p>
        </div>
      </Container>
    </footer>
  );
}
