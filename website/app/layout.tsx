import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Suspense } from "react";
import localFont from "next/font/local";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ConditionalAIButton from "@/components/ConditionalAIButton";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import { LangProvider } from "@/contexts/LangContext";
import { AuthProvider } from "@/contexts/AuthContext";
import JsonLd from "@/components/JsonLd";

const SITE_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://cardwiz.in/#org",
      name: "CardWiz",
      url: "https://cardwiz.in",
      logo: "https://cardwiz.in/opengraph-image",
      description:
        "CardWiz helps Indians pick the credit or debit card that gives the most rewards at checkout — compare 195+ Indian cards, understand bank offers, check lounge rules, and audit missed savings.",
      areaServed: "IN",
      knowsAbout: [
        "credit cards",
        "debit cards",
        "cashback",
        "reward points",
        "airport lounge access",
        "RuPay UPI credit cards",
        "Indian banks",
        "card comparison",
      ],
    },
    {
      "@type": "WebSite",
      "@id": "https://cardwiz.in/#website",
      url: "https://cardwiz.in",
      name: "CardWiz",
      inLanguage: "en-IN",
      publisher: { "@id": "https://cardwiz.in/#org" },
    },
    {
      "@type": "SoftwareApplication",
      name: "CardWiz",
      applicationCategory: "FinanceApplication",
      operatingSystem: "Web, Chrome",
      url: "https://cardwiz.in",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "INR",
      },
      description:
        "India's privacy-first credit & debit card recommendation engine, missed cashback auditor, and 2026 airport lounge spend checker.",
    },
  ],
};

// Fonts are self-hosted (woff2, SIL OFL 1.1, from Fontsource) so the build never has to
// download them from Google Fonts. Cloudflare's builder failed intermittently on that download.
// Ink and lime type system (Dec 2026): Anton for h1/h2, Inter for all other text.
// The ₹ sign and some symbols are not in the latin files, so they get their own tiny faces; Hindi uses Noto Sans Devanagari.
const inter = localFont({
  src: "./fonts/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});

// ₹, arrows, ≈ ≤ ≥, ✓ ✗ and ★ from the full Inter (rsms/inter 4.1), which the latin file lacks.
const interSymbols = localFont({
  src: "./fonts/inter-symbols-wght.woff2",
  variable: "--font-inter-symbols",
  weight: "100 900",
  display: "swap",
  preload: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+20B9, U+2190-2199, U+21A9-21AA, U+21B0-21B1, U+21B3-21B5, U+21BA-21BB, U+21D0, U+21D2, U+21D4, U+21DE-21DF, U+21E4-21E5, U+21E7, U+21EA, U+2212, U+2248, U+2260, U+2264-2265, U+25CB, U+25CF, U+2605-2606, U+2713, U+2717",
    },
  ],
});

const devanagari = localFont({
  src: "./fonts/noto-sans-devanagari-devanagari-wght-normal.woff2",
  variable: "--font-devanagari",
  weight: "100 900",
  display: "swap",
  preload: false,
  declarations: [{ prop: "unicode-range", value: "U+0900-097F, U+1CD0-1CF9, U+200C-200D, U+20A8, U+20B9, U+25CC, U+A830-A839, U+A8E0-A8FF" }],
});

const anton = localFont({
  src: "./fonts/anton-latin-400-normal.woff2",
  variable: "--font-anton-face",
  weight: "400",
  display: "swap",
});

// A ₹ drawn to sit with Anton (heavy, condensed); built from Inter Black.
const antonRupee = localFont({
  src: "./fonts/anton-rupee.woff2",
  variable: "--font-anton-rupee",
  weight: "400",
  display: "swap",
  preload: false,
  declarations: [{ prop: "unicode-range", value: "U+20B9" }],
});

// Admin and editor screens only (IDs, emails, markdown).
const jetbrains = localFont({
  src: "./fonts/jetbrains-mono-latin-wght-normal.woff2",
  variable: "--font-jetbrains",
  weight: "100 800",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL("https://cardwiz.in"),
  title: {
    default: "CardWiz — India's Smart Credit & Debit Card Reward Engine",
    template: "%s · CardWiz",
  },
  description:
    "Maximize every swipe across 195+ Indian credit and debit cards. Audit missed cashback, check 2026 airport lounge criteria, calculate true points-to-₹ value, and get live checkout alerts.",
  keywords: [
    "best credit card india",
    "credit card rewards calculator",
    "cashback cards india",
    "airport lounge spend checker",
    "rupay upi credit card",
    "CardWiz",
  ],
  openGraph: {
    title: "CardWiz — India's Smart Credit & Debit Card Reward Engine",
    description:
      "Compare 195+ Indian credit and debit cards, audit missed cashback, and pick the highest-reward card at checkout.",
    siteName: "CardWiz",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "CardWiz — India's Smart Card Reward Engine",
    description:
      "Compare 195+ Indian credit and debit cards and pick the highest-reward card at checkout. Privacy-first & free.",
  },
  // No site-wide canonical or og:url here: inherited by every page, they told
  // search engines and link previews that each page was the homepage.
  // Each page sets its own canonical; the homepage's is in app/page.tsx.
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0A0A0A" },
    { media: "(prefers-color-scheme: dark)", color: "#0A0A0A" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;
  const clarityId = process.env.NEXT_PUBLIC_CLARITY_ID;

  return (
    <html lang="en-IN" suppressHydrationWarning className={`${inter.variable} ${interSymbols.variable} ${devanagari.variable} ${jetbrains.variable} ${anton.variable} ${antonRupee.variable} h-full antialiased`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("cw_theme");if(t!=="light"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}document.documentElement.dataset.theme=t;}catch(e){}})();`,
          }}
        />
        {(gaId || clarityId) && (
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(){try{var p=new URLSearchParams(location.search);if(p.get("notrack")==="1"){localStorage.setItem("cw_analytics_optout","1");}else if(p.get("track")==="1"){localStorage.removeItem("cw_analytics_optout");}var bot=!!navigator.webdriver||/HeadlessChrome|Playwright|Puppeteer|Selenium|PhantomJS|Lighthouse/i.test(navigator.userAgent||"")||/^(localhost|127\\.0\\.0\\.1|\\[::1\\])$/.test(location.hostname);var owner=localStorage.getItem("cw_analytics_optout")==="1";if(!owner){try{var a=JSON.parse(localStorage.getItem("cwAuth")||"null");if(a&&a.user&&(a.user.isAdmin||String(a.user.email||"").toLowerCase()==="gurpreetsj8871@gmail.com")){owner=true;localStorage.setItem("cw_analytics_optout","1");}}catch(e){}}window.__cwAnalyticsExcluded=bot||owner;${gaId ? `if(window.__cwAnalyticsExcluded){window["ga-disable-${gaId}"]=true;}` : ""}}catch(e){}})();`,
            }}
          />
        )}
        {gaId && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
            <Script id="cw-ga4" strategy="afterInteractive">
              {`if(!window.__cwAnalyticsExcluded){window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}',{page_path:window.location.pathname});}`}
            </Script>
          </>
        )}
        {clarityId && (
          <Script id="cw-clarity" strategy="afterInteractive">
            {`if(!window.__cwAnalyticsExcluded){(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${clarityId}");}`}
          </Script>
        )}
      </head>
      <body className="flex min-h-full flex-col bg-bg text-fg">
        <Script
          id="cw-adsense"
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1554196751103834"
          strategy="lazyOnload"
          crossOrigin="anonymous"
        />
        <JsonLd data={SITE_LD} />
        <LangProvider>
          <AuthProvider>
            <Suspense fallback={null}>
              <AnalyticsTracker />
            </Suspense>
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
            <ConditionalAIButton />
          </AuthProvider>
        </LangProvider>
      </body>
    </html>
  );
}
