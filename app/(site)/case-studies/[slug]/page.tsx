import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CaseStudyStatusBadge } from "@/components/case-study-status";
import { ServiceMark } from "@/components/site-content";
import { Arrow } from "@/components/site-brand";
import { caseStudies, caseStudySlugs, isCaseStudySlug } from "@/lib/case-studies";
import { services } from "@/lib/services";

export async function generateStaticParams() {
  return caseStudySlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (!isCaseStudySlug(slug)) return {};
  const study = caseStudies[slug];
  return {
    title: `${study.title} | Dazbeez`,
    description: study.tagline,
    alternates: { canonical: `/case-studies/${slug}` },
  };
}

export default async function CaseStudyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  if (!isCaseStudySlug(slug)) {
    notFound();
  }

  const study = caseStudies[slug];

  return (
    <div className="site-page">
      <article className="site-section site-width max-w-4xl">
        <Link href="/case-studies" className="site-link mb-9">
          ← All case studies
        </Link>
        <header className="mb-10 border-b border-stone-300 pb-10">
          <div className="flex flex-wrap items-center gap-4">
            <p className="site-label">{study.client}</p>
            <CaseStudyStatusBadge status={study.status} tone="light" />
          </div>
          <h1 className="site-title">{study.title}</h1>
          <p className="site-lead">{study.tagline}</p>
        </header>
        {[
          ["The problem", study.problem],
          ["What we built", study.solution],
          ["Outcome", study.outcome],
        ].map(([title, text]) => (
          <section className="mb-10" key={title}>
            <h2 className="mb-4 text-2xl font-semibold tracking-tight">{title}</h2>
            <p className="text-lg leading-relaxed text-stone-700">{text}</p>
          </section>
        ))}

        {/* Full write-up or live product */}
        {study.link && (
          <div className="mb-10">
            {study.link.href.startsWith("http") ? (
              <a href={study.link.href} target="_blank" rel="noopener noreferrer" className="site-link">
                {study.link.label} →
              </a>
            ) : (
              <Link href={study.link.href} className="site-link">
                {study.link.label} →
              </Link>
            )}
          </div>
        )}

        {/* Tech stack */}
        <section className="mb-12">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Tech Stack</h2>
          <div className="flex flex-wrap gap-2">
            {study.techStack.map((tech) => (
              <span
                key={tech}
                className="px-3 py-1.5 rounded-full bg-gray-100 text-gray-700 text-sm font-medium"
              >
                {tech}
              </span>
            ))}
          </div>
        </section>

        {/* Related services */}
        <section className="mb-12">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Services used</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {study.relatedServices.map((svc) => {
              const service = services[svc];
              return (
                <Link
                  key={svc}
                  href={`/services/${svc}`}
                  className="group flex items-start gap-4 p-5 bg-white rounded-2xl border border-gray-200 hover:border-amber-400 hover:shadow-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  <ServiceMark slug={svc} />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 mb-1">{service.title}</h3>
                    <p className="text-sm text-gray-600 line-clamp-2">{service.description}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-6">
          <Link href={`/contact?service=${study.relatedServices[0]}`} className="site-button">
            Book a consultation <Arrow />
          </Link>
          <Link href="/case-studies" className="site-link">
            More case studies <Arrow direction="right" />
          </Link>
        </div>
      </article>
    </div>
  );
}
