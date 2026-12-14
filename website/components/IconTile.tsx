import type { LucideIcon } from "lucide-react";

/** Small rounded icon tile used for empty states and feature lists (replaces emoji). */
export default function IconTile({
  icon: Icon,
  className = "",
  size = "md",
}: {
  icon: LucideIcon;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const box = size === "lg" ? "h-14 w-14 rounded-2xl" : size === "sm" ? "h-9 w-9 rounded-xl" : "h-12 w-12 rounded-2xl";
  const ic = size === "lg" ? "h-7 w-7" : size === "sm" ? "h-4 w-4" : "h-6 w-6";
  return (
    <div className={`flex shrink-0 items-center justify-center bg-surface2 text-accent ${box} ${className}`} aria-hidden>
      <Icon className={ic} />
    </div>
  );
}
