import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { hexAccent } from "@/components/hex-icon";
import { HoneycombBackdrop } from "@/components/honeycomb-backdrop";
import { Reveal } from "@/components/reveal";
import { pmExample } from "@/lib/pm-example";

type ExamplePageProps = {
  params: Promise<{ slug: string }>;
};

// No `dynamicParams = false`: open-next.config.ts has no incremental cache, so
// the Worker renders on demand and a fallback:false route 404s on every cache
// miss (seen in production for #221). Non-pm slugs still 404 via notFound().
export async function generateStaticParams() {
  return [{ slug: "pm" }];
}

export async function generateMetadata({ params }: ExamplePageProps): Promise<Metadata> {
  const { slug } = await params;

  if (slug !== "pm") {
    notFound();
  }

  const title = "Sample AI program charter — Project Management — Dazbeez";
  const description =
    "A nine-slide sample program charter: measurable AI value, quarterly review gates, governance that fits any delivery method, and a clear decision ask.";
  const image = { url: pmExample.ogImage, width: 1200, height: 630, alt: pmExample.title };

  // Override the layout's homepage openGraph/twitter so shared links describe this page.
  return {
    title,
    description,
    alternates: {
      canonical: pmExample.href,
    },
    openGraph: {
      title,
      description,
      url: pmExample.href,
      siteName: "Dazbeez",
      images: [image],
      locale: "en_US",
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [pmExample.ogImage],
    },
  };
}

export default async function PmExamplePage({ params }: ExamplePageProps) {
  const { slug } = await params;

  if (slug !== "pm") {
    notFound();
  }

  const accent = hexAccent("pm");

  return (
    <div className="py-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <Link
          href="/services/pm"
          className="inline-flex items-center text-amber-600 hover:text-amber-700 mb-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded"
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Project Management
        </Link>

        {/* Header */}
        <Reveal>
          <header className="mb-8">
            <p
              className="text-sm font-semibold uppercase tracking-[0.32em] mb-3"
              style={{ color: accent.icon }}
            >
              {pmExample.eyebrow}
            </p>
            <h1 className="text-4xl font-bold leading-[1.05] tracking-tight text-gray-900 md:text-5xl xl:text-[3.2rem] mb-4">
              {pmExample.title}
            </h1>
            <p className="text-lg text-gray-700 leading-relaxed max-w-3xl">
              {pmExample.intro}
            </p>
          </header>
        </Reveal>

        {/* Disclaimer */}
        <Reveal>
          <p className="mb-12 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-gray-700 leading-relaxed">
            {pmExample.disclaimer}
          </p>
        </Reveal>

        {/* What it shows */}
        <Reveal>
          <section className="mb-12">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">What it shows</h2>
            <ul className="grid md:grid-cols-2 gap-4">
              {pmExample.highlights.map((highlight, index) => (
                <li key={index} className="flex items-start gap-3">
                  <span
                    className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-sm font-semibold mt-0.5"
                    style={{ background: accent.fill, color: accent.icon, border: `1px solid ${accent.stroke}` }}
                    aria-hidden="true"
                  >
                    ✓
                  </span>
                  <span className="text-gray-700">{highlight}</span>
                </li>
              ))}
            </ul>
          </section>
        </Reveal>

        {/* Slide gallery */}
        <Reveal>
          <section className="mb-12">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">The nine slides</h2>
            <ol className="grid gap-8">
              {pmExample.slides.map((slide) => (
                <li key={slide.n}>
                  <figure>
                    <a
                      href={slide.src}
                      className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                    >
                      <Image
                        src={slide.src}
                        alt={`Slide ${slide.n}: ${slide.title}. ${slide.summary}`}
                        width={1600}
                        height={900}
                        priority={slide.n === 1}
                        sizes="(min-width: 1024px) 960px, 100vw"
                        className="w-full h-auto rounded-xl border border-gray-200"
                      />
                    </a>
                    <figcaption className="mt-3">
                      <p className="font-semibold text-gray-900">
                        {String(slide.n).padStart(2, "0")} · {slide.title}
                      </p>
                      <p className="text-sm text-gray-600">{slide.summary}</p>
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ol>
          </section>
        </Reveal>

        {/* Download */}
        <Reveal>
          <div className="mb-12">
            <a
              href={pmExample.pdfHref}
              download
              className="inline-block px-8 py-3 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-offset-2"
            >
              {pmExample.pdfLabel}
            </a>
          </div>
        </Reveal>

        {/* CTA */}
        <Reveal>
          <div className="relative overflow-hidden bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-8 md:p-12 text-center text-white">
            <HoneycombBackdrop opacity={0.08} color="#FBBF24" />
            <div className="relative">
              <h2 className="text-2xl md:text-3xl font-bold mb-4">
                Need a program charter like this?
              </h2>
              <p className="text-gray-300 mb-6 max-w-xl mx-auto">
                Tell us the program and the decision you need. We&apos;ll shape
                the charter, the measures and the gates around how your teams
                already work.
              </p>
              <Link
                href="/contact?service=pm"
                className="inline-block px-8 py-3 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900"
              >
                Book a consultation
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
