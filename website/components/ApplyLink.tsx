"use client";

import { cardApplyUrl } from "@/lib/affiliate";
import { track } from "@/lib/analytics";

/**
 * "Apply" link for a card, shown only when we have a paying (affiliate) apply link
 * for it. Renders nothing otherwise. Fires the same affiliate_outbound_click event
 * as the other Apply buttons, with a placement so the funnel can be split by page.
 */
export default function ApplyLink({
  bank,
  cardId,
  placement,
  className,
  children,
}: {
  bank: string;
  cardId: string;
  placement: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const href = cardApplyUrl(bank, cardId);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="sponsored noopener noreferrer"
      className={className}
      onClick={(e) => {
        e.stopPropagation();
        track("affiliate_outbound_click", { placement, cardId, bank });
      }}
    >
      {children ?? "Apply ↗"}
    </a>
  );
}
