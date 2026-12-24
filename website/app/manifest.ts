import type { MetadataRoute } from "next";

export const dynamic = "force-static";

// PWA / install manifest. Colors match the Ink and lime theme. Icons live in /public.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CardWiz — India's Smart Card Reward Finder",
    short_name: "CardWiz",
    description:
      "See which credit or debit card saves you the most at checkout. Compare 195+ Indian cards. Privacy-first.",
    start_url: "/",
    display: "standalone",
    background_color: "#0A0A0A",
    theme_color: "#0A0A0A",
    shortcuts: [
      { name: "Which card should I use?", short_name: "Which card?", url: "/which-card" },
      { name: "Check my statement", short_name: "Statement", url: "/statement-check" },
      { name: "Missed savings audit", short_name: "Audit", url: "/audit" },
    ],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
