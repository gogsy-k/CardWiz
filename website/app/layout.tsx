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

// Fonts are self-hosted (variable woff2, latin subset, SIL OFL 1.1, from Fontsource)
// so the build never has to download them from Google Fonts. Cloudflare's builder
// failed intermittently on that download.
const jakarta = localFont({
  src: "./fonts/plus-jakarta-sans-latin-wght-normal.woff2",
  variable: "--font-jakarta",
  weight: "200 800",
  display: "swap",
});

const fraunces = localFont({
  src: [
    { path: "./fonts/fraunces-latin-wght-normal.woff2", style: "normal", weight: "100 900" },
    { path: "./fonts/fraunces-latin-wght-italic.woff2", style: "italic", weight: "100 900" },
  ],
  variable: "--font-fraunces",
  display: "swap",
});

const anton = localFont({
  src: "./fonts/anton-latin-400-normal.woff2",
  variable: "--font-anton-face",
  weight: "400",
  display: "swap",
});

const jetbrains = localFont({
  src: "./fonts/jetbrains-mono-latin-wght-normal.woff2",
  variable: "--font-jetbrains",
  weight: "100 800",
  display: "swap",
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
    { media: "(prefers-color-scheme: light)", color: "#F8F7F4" },
    { media: "(prefers-color-scheme: dark)", color: "#0B0F17" },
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
    <html lang="en-IN" suppressHydrationWarning className={`${jakarta.variable} ${fraunces.variable} ${jetbrains.variable} ${anton.variable} h-full antialiased`}>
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
