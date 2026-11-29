"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";

import { FoodCursor } from "@/components/motion/FoodCursor";
import { PreferencesProvider } from "@/components/preferences/PreferencesProvider";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <PreferencesProvider>{children}</PreferencesProvider>
      <FoodCursor />
    </MotionConfig>
  );
}
