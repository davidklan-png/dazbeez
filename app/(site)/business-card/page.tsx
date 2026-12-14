import type { Metadata } from "next";
import Link from "next/link";
import { Arrow, Wordmark } from "@/components/site-brand";

export const metadata: Metadata = {
  title: "Dazbeez NFC Business Card — How It Works",
  description:
    "See how the Dazbeez NFC business card turns a tap into contact save, lead capture, and a useful return path after the event.",
  alternates: {
    canonical: "/business-card",
  },
  openGraph: {
    title: "Dazbeez NFC Business Card — How It Works",
    description:
      "See how the Dazbeez NFC card turns a tap into contact save, lead capture, and later follow-up.",
    url: "https://dazbeez.com/business-card",
    images: [
      {
        url: "/business-card/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Dazbeez NFC business card explainer",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Dazbeez NFC Business Card — How It Works",
    description:
      "See how the Dazbeez NFC card turns a tap into contact save, lead capture, and later follow-up.",
    images: ["/business-card/opengraph-image"],
  },
};

const touchpoints = [
  {
    title: "1. Tap or scan",
    body: "The card opens a mobile landing page from an NFC tag or QR code.",
  },
  {
    title: "2. Save the contact",
    body: "Save David’s vCard directly to your contacts.",
  },
  {
    title: "3. Share their info",
    body: "Use Google sign-in or fill out a short form to share your details.",
  },
  {
    title: "4. Follow up later",
    body: "Tap again to explore services, send a message or connect on LinkedIn.",
  },
];

const architecture = [
  {
    title: "Physical card",
    caption: "NFC tag + QR code",
    detail: "One tokenized URL lives on the card so every tap starts in the same place.",
  },
  {
    title: "Landing flow",
    caption: "hi.dazbeez.com",
    detail: "Cloudflare Pages serves the landing page, vCard, OAuth callbacks, and thank-you flow.",
  },
  {
    title: "Lead capture",
    caption: "D1 + contact events",
    detail: "We keep a single contact per person and log each registration separately.",
  },
  {
    title: "Notifications",
    caption: "Discord + email",
    detail: "Successful captures trigger Discord alerts and a follow-up email with a return path.",
  },
  {
    title: "Main site",
    caption: "dazbeez.com",
    detail:
      "Visitors can explore services and get in touch. Our team can review registrations in the internal dashboard.",
  },
];

export default function BusinessCardPage() {
  return (
    <div className="site-page">
      <header className="site-width site-section grid items-center gap-12 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="site-label">NFC business card</p>
          <h1 className="site-title">Stay in touch with a tap.</h1>
          <p className="site-lead">
            Tap the card with your phone or scan the QR code to save David’s contact details, share yours or
            visit Dazbeez again later.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <a href="https://hi.dazbeez.com/hi/Dn7UtNCb" className="site-button">
              Try the live card <Arrow />
            </a>
            <a href="/api/vcard" download="david-klan.vcf" className="site-link">
              Save David’s vCard <Arrow direction="down" />
            </a>
          </div>
        </div>
        <div className="mx-auto flex aspect-[1.75] w-full max-w-lg -rotate-3 flex-col justify-between rounded-2xl bg-[#ffbf18] p-[7%] shadow-xl">
          <div className="flex items-center justify-between">
            <Wordmark />
            <svg
              viewBox="0 0 42 40"
              width="40"
              height="40"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M7 15q3 5 0 10m7-15q6 10 0 20m8-24q9 14 0 28M30 3q11 17 0 34" />
            </svg>
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">David Klan</h2>
            <p className="text-sm">AI, Automation &amp; Data Consulting</p>
          </div>
        </div>
      </header>
      <section className="site-section white">
        <div className="site-width">
          <h2 className="site-heading">How it works</h2>
          <div className="mt-10 grid gap-8 md:grid-cols-2 xl:grid-cols-4">
            {touchpoints.map((item) => (
              <article key={item.title} className="border-t border-stone-300 pt-5">
                <h3 className="text-xl font-semibold tracking-tight">{item.title}</h3>
                <p className="mt-3 leading-relaxed text-stone-700">{item.body}</p>
              </article>
            ))}
          </div>
          <Link href="/nfc" className="site-link mt-6">
            See the mobile demo <Arrow />
          </Link>
        </div>
      </section>
      <section className="site-section site-width">
        <h2 className="site-heading">Behind the card</h2>
        <dl className="mt-10 divide-y divide-stone-300">
          {architecture.map((item) => (
            <div key={item.title} className="grid gap-3 py-5 md:grid-cols-[1fr_1fr_2fr]">
              <dt className="font-semibold">{item.title}</dt>
              <dd>{item.caption}</dd>
              <dd className="text-stone-700">{item.detail}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-8 flex flex-wrap items-center gap-6">
          <Link href="/case-studies/networking-card" className="site-button">
            Read the case study <Arrow />
          </Link>
          <Link href="/services" className="site-link">
            Explore services <Arrow direction="right" />
          </Link>
        </div>
      </section>
    </div>
  );
}
