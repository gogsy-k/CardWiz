"use client";

import { track } from "@/lib/analytics";

/** Plain external/affiliate anchor that fires unified analytics telemetry on click. */
export default function TrackedLink({
  event,
  data,
  className,
  children,
  ...rest
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  event: string;
  data?: Record<string, string | number | boolean>;
}) {
  return (
    <a {...rest} className={className} onClick={() => track(event, data)}>
      {children}
    </a>
  );
}
