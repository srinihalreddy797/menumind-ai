import type { Metadata, Viewport } from "next";
import { Allura, Bodoni_Moda, Cormorant_Garamond, Inter } from "next/font/google";
import type { ReactNode } from "react";

import { Providers } from "@/components/Providers";
import { THEME_SCRIPT } from "@/components/ui/ThemeToggle";

import "@/styles/globals.css";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

/** High-contrast editorial serif for the oversized headlines. */
const editorial = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-bodoni",
  display: "swap",
});

const sans = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

/** Connected script used only for the MenuMind signature wordmark. */
const signature = Allura({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-signature",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "MenuMind AI · Your AI dining companion",
    template: "%s · MenuMind AI",
  },
  description:
    "Scan, explore and ask. MenuMind AI explains dishes, spice levels and allergens from each restaurant's real menu, by voice or text.",
};

export const viewport: Viewport = {
  themeColor: "#f5f0e7",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The theme attribute is set by THEME_SCRIPT before React hydrates, hence suppressHydrationWarning.
    <html lang="en" className={`${display.variable} ${editorial.variable} ${sans.variable} ${signature.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-bg"
        >
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
