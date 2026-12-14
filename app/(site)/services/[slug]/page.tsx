import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ServiceMark } from "@/components/site-content";
import { Arrow } from "@/components/site-brand";
import { isServiceSlug, services, serviceSlugs } from "@/lib/services";
import { caseStudiesByService } from "@/lib/case-studies";

type ServicePageProps = {
  params: Promise<{ slug: string }>;
};

function truncateDescription(description: string, maxLength = 155) {
  if (description.length <= maxLength) {
    return description;
  }

  // Cut at the last word boundary so the snippet never ends mid-word.
  const cut = description.slice(0, description.lastIndexOf(" ", maxLength - 1));
  return `${cut.replace(/[\s,;:—–-]+$/, "")}…`;
}

export async function generateStaticParams() {
  return serviceSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: ServicePageProps): Promise<Metadata> {
  const { slug } = await params;

  if (!isServiceSlug(slug)) {
    notFound();
  }

  const service = services[slug];

  return {
    title: `${service.title} — Dazbeez`,
    description: truncateDescription(service.fullDescription),
    alternates: {
      canonical: `/services/${slug}`,
    },
  };
}

export default async function ServicePage({ params }: ServicePageProps) {
  const { slug } = await params;

  if (!isServiceSlug(slug)) {
    notFound();
  }

  const service = services[slug];
  const relatedStudies = caseStudiesByService(slug);

  return (
    <div className="site-page">
      <div className="site-width site-section max-w-5xl">
        <Link href="/services" className="site-link mb-8">
          ← All services
        </Link>
        <header className="mb-12 border-b border-stone-300 pb-10">
          <ServiceMark slug={slug} />
          <h1 className="site-title">{service.title}</h1>
          <p className="site-lead">{service.description}</p>
        </header>

        {/* Full Description */}
        <section className="mb-12">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Overview</h2>
          <p className="text-lg text-gray-700 leading-relaxed">{service.fullDescription}</p>
        </section>

        {/* Use Cases */}
        <section className="mb-12">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">What we deliver</h2>
          <ul className="grid md:grid-cols-2 gap-4">
            {service.useCases.map((useCase, index) => (
              <li key={index} className="flex items-start gap-3">
                <span
                  className="flex-shrink-0 w-6 h-6 rounded-full bg-amber-300 flex items-center justify-center text-sm font-semibold mt-0.5"
                  aria-hidden="true"
                >
                  ✓
                </span>
                <span className="text-gray-700">{useCase}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Practical example */}
        {service.example && (
          <section className="mb-12">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">Practical example</h2>
            <Link
              href={service.example.href}
              className="group flex items-start justify-between gap-4 p-5 bg-white rounded-2xl border border-gray-200 hover:border-amber-400 hover:shadow-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-stone-600 mb-1">
                  Sample program charter
                </p>
                <h3 className="font-semibold text-gray-900 group-hover:text-amber-700 transition-colors mb-1">
                  {service.example.title}
                </h3>
                <p className="text-sm text-gray-600">{service.example.tagline}</p>
              </div>
              <svg
                className="w-5 h-5 text-amber-700 flex-shrink-0 mt-1"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </section>
        )}

        {/* Related Services */}
        <section className="mb-12">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Pairs well with</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {service.related.map((relSlug) => {
              const rel = services[relSlug];
              return (
                <Link
                  key={relSlug}
                  href={`/services/${relSlug}`}
                  className="group flex items-start gap-4 p-5 bg-white rounded-2xl border border-gray-200 hover:border-amber-400 hover:shadow-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  <ServiceMark slug={relSlug} />
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 mb-1">{rel.title}</h3>
                    <p className="text-sm text-gray-600 line-clamp-2">{rel.description}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Case studies */}
        {relatedStudies.length > 0 && (
          <section className="mb-12">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">In practice</h2>
            <div className="grid gap-4">
              {relatedStudies.map((study) => (
                <Link
                  key={study.slug}
                  href={`/case-studies/${study.slug}`}
                  className="group flex items-start justify-between gap-4 p-5 bg-white rounded-2xl border border-gray-200 hover:border-amber-400 hover:shadow-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-stone-600 mb-1">
                      {study.client}
                    </p>
                    <h3 className="font-semibold text-gray-900 group-hover:text-amber-700 transition-colors mb-1">
                      {study.title}
                    </h3>
                    <p className="text-sm text-gray-600">{study.tagline}</p>
                  </div>
                  <svg
                    className="w-5 h-5 text-amber-700 flex-shrink-0 mt-1"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              ))}
            </div>
          </section>
        )}

        <Link href={`/contact?service=${slug}`} className="site-button">
          Discuss {service.title} <Arrow />
        </Link>
        <div className="mt-6">
          <a href="#main-content" className="site-link">
            ↑ Back to top
          </a>
        </div>
      </div>
    </div>
  );
}
