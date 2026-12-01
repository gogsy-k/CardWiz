import { useId } from "react";

/**
 * CardWiz bespoke fintech emblem — brushed obsidian card tile, emerald EMV chip, sapphire accent.
 */
export default function BrandMark({
  className,
  size = 24,
  title = "CardWiz",
}: {
  className?: string;
  size?: number;
  title?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const bg = `bg${uid}`;
  const card = `cd${uid}`;
  const chip = `ch${uid}`;
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 128 128"
      role="img"
      aria-label={title}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={bg} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1E293B" />
          <stop offset="1" stopColor="#0B0F17" />
        </linearGradient>
        <linearGradient id={card} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#EEF2FF" />
        </linearGradient>
        <linearGradient id={chip} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#34D399" />
          <stop offset="1" stopColor="#059669" />
        </linearGradient>
      </defs>
      <rect width="128" height="128" rx="30" fill={`url(#${bg})`} />
      <g transform="rotate(-10 64 68)">
        <rect x="24" y="45" width="80" height="54" rx="10" fill={`url(#${card})`} />
        <rect x="34" y="57" width="16" height="12" rx="3" fill={`url(#${chip})`} />
        <path d="M42 57 V69 M34 63 H50" stroke="#0B0F17" strokeOpacity="0.18" strokeWidth="1" />
        <rect x="34" y="80" width="54" height="5" rx="2.5" fill="#1E40AF" opacity="0.28" />
        <rect x="34" y="88" width="28" height="4" rx="2" fill="#0B0F17" opacity="0.14" />
      </g>
      <path
        d="M99 16 C99 28,99 30,115 33 C99 36,99 38,99 50 C99 38,99 36,83 33 C99 30,99 28,99 16 Z"
        fill="#34D399"
      />
    </svg>
  );
}
