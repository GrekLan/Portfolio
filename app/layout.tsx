import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, IBM_Plex_Mono, Inter_Tight, Jolly_Lodger, Marcellus, Pinyon_Script } from "next/font/google";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { links, profile, seo } from "@/data/content";
import "./globals.css";

// Open-licence faces used by the reference sites: Marcellus (Orvae's chapter titles), Barlow Condensed
// (Route 66's counters and labels) and a script for single accent words. Inter Tight gives the light,
// tightly tracked statements; IBM Plex Mono carries the metadata.
const display = Marcellus({ weight: "400", subsets: ["latin"], variable: "--font-display", display: "swap" });
const sans = Inter_Tight({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const cond = Barlow_Condensed({
  weight: ["500", "600", "800"],
  subsets: ["latin"],
  variable: "--font-cond",
  display: "swap",
  preload: false,
});
// The logo's jagged title-card lettering (OFL). Preloaded: the loader shows it first.
const logo = Jolly_Lodger({ weight: "400", subsets: ["latin"], variable: "--font-logo", display: "block" });
const script = Pinyon_Script({ weight: "400", subsets: ["latin"], variable: "--font-script", display: "swap", preload: false });
const mono = IBM_Plex_Mono({
  weight: ["400", "500"],
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
  preload: false,
});
// Shippori Mincho (OFL) subset to just the kanji this site uses: ~10 KB instead of the CJK
// slices. If you add new kanji, regenerate it (see README → Fonts).
const jp = localFont({
  src: "./fonts/ShipporiMincho-subset.woff2",
  weight: "600",
  variable: "--font-jp",
  display: "swap",
  preload: false,
  fallback: ["Hiragino Mincho ProN", "Yu Mincho", "serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(profile.siteUrl),
  title: { default: seo.title, template: `%s · ${profile.name}` },
  description: seo.description,
  keywords: [...seo.keywords],
  authors: [{ name: profile.name, url: profile.siteUrl }],
  creator: profile.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "profile",
    url: "/",
    siteName: profile.name,
    title: seo.title,
    description: seo.description,
    firstName: profile.firstName,
    lastName: profile.lastName,
  },
  twitter: { card: "summary_large_image", title: seo.title, description: seo.description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0a0b0d",
  width: "device-width",
  initialScale: 1,
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  jobTitle: profile.role,
  url: profile.siteUrl,
  email: `mailto:${profile.email}`,
  alumniOf: "Pranveer Singh Institute of Technology",
  sameAs: links.filter((l) => l.href.startsWith("https://")).map((l) => l.href),
};

// Runs before paint: a visitor who already entered this session skips the gate without a flash.
const stageScript = `try{if(sessionStorage.getItem("entered")==="1")document.documentElement.dataset.stage="site"}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-stage="gate"
      className={`${display.variable} ${sans.variable} ${cond.variable} ${script.variable} ${mono.variable} ${jp.variable} ${logo.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: stageScript }} />
        <noscript>
          <style>{`.enter-gate{display:none!important}html{overflow:auto!important}`}</style>
        </noscript>
      </head>
      <body className="min-h-screen font-sans antialiased">
        <a
          href="#main"
          className="fixed left-4 top-4 z-[100] -translate-y-20 rounded-full bg-bone px-4 py-2 font-mono text-sm text-void transition-transform focus:translate-y-0"
        >
          Skip to content
        </a>
        {children}
        <script
          type="application/ld+json"
          // Static, trusted content from content.ts.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </body>
    </html>
  );
}
