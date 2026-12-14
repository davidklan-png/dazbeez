import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Arrow } from "@/components/site-brand";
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

  return (
    <div className="site-page">
      <div className="site-width site-section max-w-5xl">
        <Link href="/services/pm" className="site-link mb-8">
          ← Project Management
        </Link>
        <header className="mb-8">
          <p className="site-label">{pmExample.eyebrow}</p>
          <h1 className="site-title">{pmExample.title}</h1>
          <p className="site-lead">{pmExample.intro}</p>
        </header>

        {/* Disclaimer */}
        <p className="mb-12 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-gray-700 leading-relaxed">
          {pmExample.disclaimer}
        </p>

        {/* What it shows */}
        <section className="mb-12">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">What it shows</h2>
          <ul className="grid md:grid-cols-2 gap-4">
            {pmExample.highlights.map((highlight, index) => (
              <li key={index} className="flex items-start gap-3">
                <span
                  className="flex-shrink-0 w-6 h-6 rounded-full bg-amber-300 flex items-center justify-center text-sm font-semibold mt-0.5"
                  aria-hidden="true"
                >
                  ✓
                </span>
                <span className="text-gray-700">{highlight}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Slide gallery */}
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

        <div className="flex flex-wrap items-center gap-6">
          <a href={pmExample.pdfHref} download className="site-button">
            {pmExample.pdfLabel} <Arrow direction="down" />
          </a>
          <Link href="/contact?service=pm" className="site-link">
            Book a consultation <Arrow />
          </Link>
        </div>
      </div>
    </div>
  );
}
