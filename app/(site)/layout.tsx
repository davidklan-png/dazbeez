import type { Metadata } from "next";
import { Wordmark } from "@/components/site-brand";
import { serviceList } from "@/lib/services";
import "./site.css";
import Link from "next/link";
import { SiteNavigation } from "@/components/site-navigation";
import { RootDocument } from "@/components/root-document";

export const metadata: Metadata = {
  title: "Dazbeez - AI, Automation & Data Solutions",
  description:
    "Transform your business with AI integration, automation, data management, and governance services.",
  metadataBase: new URL("https://dazbeez.com"),
  manifest: "/manifest.webmanifest",
  alternates: {
    canonical: "/",
  },
  icons: {
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Dazbeez",
  },
  openGraph: {
    title: "Dazbeez - AI, Automation & Data Solutions",
    description:
      "Transform your business with AI integration, automation, data management, and governance services.",
    url: "https://dazbeez.com",
    siteName: "Dazbeez",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Dazbeez AI, Automation & Data Solutions",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Dazbeez - AI, Automation & Data Solutions",
    description:
      "Transform your business with AI integration, automation, data management, and governance services.",
    images: ["/twitter-image"],
  },
};

function Footer() {
  return (
    <footer className="site-footer py-14">
      <div className="site-width">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-[2fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" aria-label="Dazbeez home">
              <Wordmark />
            </Link>
            <p className="mt-4 max-w-xs text-stone-300">AI, automation and data consulting based in Japan.</p>
            <a className="mt-4 inline-block" href="mailto:hello@dazbeez.com">
              hello@dazbeez.com
            </a>
          </div>
          <div>
            <h2 className="mb-4 font-semibold">Services</h2>
            <ul className="space-y-3 text-sm text-stone-300">
              {serviceList.map(({ slug, title }) => (
                <li key={slug}>
                  <Link href={`/services/${slug}`}>{title}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="mb-4 font-semibold">Connect</h2>
            <ul className="space-y-3 text-sm text-stone-300">
              <li>
                <Link href="/case-studies">Selected work</Link>
              </li>
              <li>
                <Link href="/about">About David</Link>
              </li>
              <li>
                <Link href="/contact">Contact us</Link>
              </li>
              <li>
                <Link href="/business-card">About the card</Link>
              </li>
              <li>
                <Link href="/nfc">NFC quick access</Link>
              </li>
              <li>
                <a href="https://www.linkedin.com/in/david-klan" target="_blank" rel="noopener noreferrer">
                  LinkedIn ↗
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-12 flex flex-wrap justify-between gap-5 border-t border-white/20 pt-6 text-xs leading-6 text-stone-300">
          <p>
            &copy; {new Date().getFullYear()} Dazbeez G.K. (合同会社) · 法人番号: 登記中. All rights reserved.
          </p>
          <div className="flex gap-6">
            <Link href="/privacy-policy">Privacy Policy</Link>
            <Link href="/terms-of-service">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <RootDocument>
      <SiteNavigation />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer />
    </RootDocument>
  );
}
