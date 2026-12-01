import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Suspense } from "react";
import { Geist, Space_Grotesk } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ConditionalAIButton from "@/components/ConditionalAIButton";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import { LangProvider } from "@/contexts/LangContext";
import { AuthProvider } from "@/contexts/AuthContext";
import JsonLd from "@/components/JsonLd";

// Sitewide structured data — Organization + WebSite (knowledge graph + GEO/AI engines).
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
        "CardWiz helps Indians pick the credit or debit card that gives the most rewards at checkout — compare 195+ Indian cards, understand bank offers, and never overpay.",
      areaServed: "IN",
      knowsAbout: [
        "credit cards",
        "debit cards",
        "cashback",
        "reward points",
        "credit card offers",
        "Indian banks",
        "UPI",
        "RuPay",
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
  ],
};

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Display font for headings (h1/h2). Body stays Geist.
const spaceGrotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://cardwiz.in"),
  title: {
    default: "CardWiz — India's Smart Credit & Debit Card Reward Finder",
    template: "%s · CardWiz",
  },
  description:
    "Find the highest-cashback credit or debit card at checkout. Compare 195+ Indian cards, track bank offers, check lounge rules, and audit missed savings — privacy-first & free.",
  keywords: [
    "best credit card india",
    "credit card rewards",
    "cashback cards india",
    "card comparison",
    "amazon best card",
    "CardWiz",
  ],
  openGraph: {
    title: "CardWiz — India's Smart Card Reward Finder",
    description:
      "Compare 195+ Indian credit and debit cards and pick the highest-reward card at checkout. Free & privacy-first.",
    url: "https://cardwiz.in",
    siteName: "CardWiz",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "CardWiz — India's Smart Card Reward Finder",
    description:
      "Compare 195+ Indian credit and debit cards and pick the highest-reward card at checkout. Free & privacy-first.",
  },
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
};

// Address-bar / PWA chrome color — matches the dark site background.
export const viewport: Viewport = {
  themeColor: "#0C1018",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;
  const clarityId = process.env.NEXT_PUBLIC_CLARITY_ID;

  return (
    <html lang="en" className={`${geistSans.variable} ${spaceGrotesk.variable} h-full antialiased`}>
      <head>
        {/* Google AdSense */}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1554196751103834"
          crossOrigin="anonymous"
        />
        {gaId && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
            <Script id="cw-ga4" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}',{page_path:window.location.pathname});`}
            </Script>
          </>
        )}
        {clarityId && (
          <Script id="cw-clarity" strategy="afterInteractive">
            {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${clarityId}");`}
          </Script>
        )}
      </head>
      <body className="flex min-h-full flex-col">
        {/* Sitewide structured data — in <body> so AdSense's head-script injection
            can't shift it and break hydration. JSON-LD is valid anywhere in the doc. */}
        <JsonLd data={SITE_LD} />
        <LangProvider>
          <AuthProvider>
            <Suspense fallback={null}>
              <AnalyticsTracker />
            </Suspense>
            <Navbar />
            <main className="flex-1 pb-14 sm:pb-0">{children}</main>
            <Footer />
            <ConditionalAIButton />
          </AuthProvider>
        </LangProvider>
      </body>
    </html>
  );
}
