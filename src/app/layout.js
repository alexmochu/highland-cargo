import "./globals.css";
import Script from "next/script";
import localFont from "next/font/local";
import { CSPostHogProvider } from './provider'
import { AuthProvider } from "@/components/auth-provider";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { Header } from "@/components/Header";
import RevealObserver from "@/components/RevealObserver";
import { Toaster } from '@/components/ui/toaster'
import { Toaster as SonnerToaster } from '@/components/ui/sonner'
import { getURL } from '@/utils/helpers';

// Self-hosted (next/font/local) rather than next/font/google -- fetching
// from Google Fonts at build time is a network dependency that breaks the
// build in sandboxed/restricted environments; local files have none. Both
// are variable fonts, so a single file covers the whole weight range.
const bigShoulders = localFont({
  src: "./fonts/big-shoulders-display.woff2",
  weight: "600 800",
  variable: "--font-display",
  display: "swap",
});
const plexSans = localFont({
  src: "./fonts/ibm-plex-sans.woff2",
  weight: "400 700",
  variable: "--font-body",
  display: "swap",
});

const title = 'Highland Cargo Africa: Global Wholesale & Logistic Solutions';
const description = 'Moving Anything Anywhere, Fast — Wholesale sourcing, bulk procurement, and international air & sea freight from Dubai, China, and the UK to Kenya & East Africa. Request a wholesale quote today.';
const siteUrl = getURL();
const ogImageUrl = getURL('/highland-cargo.png');

export const metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  keywords: [
    'Highland Cargo Africa',
    'wholesale suppliers Kenya',
    'wholesale sourcing Dubai China UK',
    'bulk cargo shipping Kenya',
    'cargo shipping Kenya',
    'air freight Nairobi',
    'sea freight Mombasa',
    'Dubai to Kenya shipping',
    'China to Kenya shipping',
    'UK to Kenya cargo',
    'customs clearance East Africa',
  ],
  alternates: {
    canonical: siteUrl,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    title,
    description,
    url: siteUrl,
    siteName: 'Highland Cargo Africa',
    type: 'website',
    locale: 'en_KE',
    images: [
      {
        url: ogImageUrl,
        width: 1200,
        height: 630,
        alt: 'Highland Cargo Africa: Moving Anything Anywhere, Fast',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: [ogImageUrl],
  },
  other: {
    'geo.region': 'KE-110',
    'geo.placename': 'Nairobi, Kenya',
    'geo.position': '-1.2921;36.8219',
    'ICBM': '-1.2921, 36.8219',
  },
  icons: {
    icon: "/favicon.png",
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": ["Organization", "LocalBusiness"],
      "@id": `${siteUrl}#organization`,
      "name": "Highland Cargo Africa",
      "url": siteUrl,
      "logo": ogImageUrl,
      "image": ogImageUrl,
      "description": description,
      "telephone": "+254707126666",
      "areaServed": ["Kenya", "East Africa", "United Arab Emirates", "China", "United Kingdom", "Worldwide"],
      "address": {
        "@type": "PostalAddress",
        "addressLocality": "Nairobi",
        "addressCountry": "KE",
      },
      "contactPoint": {
        "@type": "ContactPoint",
        "telephone": "+254707126666",
        "contactType": "customer service",
        "areaServed": ["KE", "AE", "CN", "GB"],
        "availableLanguage": ["English", "Swahili"],
      },
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}#website`,
      "url": siteUrl,
      "name": "Highland Cargo Africa",
      "publisher": { "@id": `${siteUrl}#organization` },
      "potentialAction": {
        "@type": "SearchAction",
        "target": `${siteUrl}/products?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${bigShoulders.variable} ${plexSans.variable}`}>
      <CSPostHogProvider>
        <body>
          <Script src="https://js.paystack.co/v2/inline.js" strategy="afterInteractive" />
          {/* JSON-LD doesn't need to live in <head> — Next.js renders script
              tags like this wherever they appear in the tree. */}
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
          />
          <RevealObserver />
          <LocaleProvider>
            <AuthProvider>
              <Header/>
              <div className="flex min-h-screen flex-col">
                <main className="flex-1">{children}</main>
              </div>
              <Toaster />
              <SonnerToaster richColors position="top-right" />
            </AuthProvider>
          </LocaleProvider>
        </body>
      </CSPostHogProvider>
    </html>
  );
}
