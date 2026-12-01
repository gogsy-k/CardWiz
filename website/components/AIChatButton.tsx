"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";

export default function AIChatButton() {
  const reduce = useReducedMotion();
  const pathname = usePathname();
  if (pathname === "/ai") return null;
  return (
    <motion.div
      className="fixed bottom-4 right-4 z-50 sm:bottom-5 sm:right-5"
      animate={reduce ? undefined : { scale: [1, 1.06, 1] }}
      transition={reduce ? undefined : { duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
    >
      <Link
        href="/ai"
        title="CardWiz AI — ask anything about cards"
        className="flex h-11 w-11 items-center justify-center rounded-full bg-accent shadow-lg transition-transform hover:scale-105 sm:h-14 sm:w-14"
        aria-label="Open AI chat"
      >
        <span className="text-xl sm:text-2xl">🤖</span>
      </Link>
    </motion.div>
  );
}
