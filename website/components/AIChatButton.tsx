"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { Bot } from "lucide-react";

export default function AIChatButton() {
  const reduce = useReducedMotion();
  const pathname = usePathname();
  if (pathname === "/ai" || pathname === "/sign-in") return null;
  return (
    <motion.div
      className="fixed bottom-4 right-4 z-50 sm:bottom-5 sm:right-5"
      animate={reduce ? undefined : { scale: [1, 1.04, 1] }}
      transition={reduce ? undefined : { duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
    >
      <Link
        href="/ai"
        title="CardWiz AI — ask anything about cards"
        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-obsidian text-white shadow-xl transition-transform hover:scale-105 sm:h-13 sm:w-13"
        aria-label="Open AI chat"
      >
        <Bot className="h-4 w-4 sm:h-6 sm:w-6" />
      </Link>
    </motion.div>
  );
}
