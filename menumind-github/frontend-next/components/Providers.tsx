"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";

import { FoodCursor } from "@/components/motion/FoodCursor";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      {children}
      <FoodCursor />
    </MotionConfig>
  );
}
