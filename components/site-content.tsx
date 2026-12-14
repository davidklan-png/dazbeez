import Link from "next/link";
import { Arrow } from "@/components/site-brand";
import { CaseStudyStatusBadge } from "@/components/case-study-status";
import { serviceList, services, type ServiceSlug } from "@/lib/services";
import { caseStudyList } from "@/lib/case-studies";

const marks = {
  ai: (
    <>
      <path fill="#ffbf18" d="M23 3c2 14 6 19 20 21-14 2-18 6-20 21C21 30 17 26 3 24 17 22 21 17 23 3Z" />
      <path d="M39 3v10m-5-5h10M8 35v8m-4-4h8" />
    </>
  ),
  automation: (
    <>
      <path d="M9 19a16 16 0 0 1 27-7l5 6m0-11v11H30M39 29a16 16 0 0 1-27 7l-5-6m0 11V30h11" />
      <path d="m26 13-11 13h8l-1 9 11-14h-8z" fill="#ffbf18" />
    </>
  ),
  data: (
    <>
      <path d="M7 12v24c0 9 34 9 34 0V12M7 24c0 9 34 9 34 0" />
      <ellipse cx="24" cy="12" rx="17" ry="7" fill="#ffbf18" />
    </>
  ),
  governance: (
    <>
      <path d="M24 3 6 10v12c0 11 9 19 18 23 9-4 18-12 18-23V10Z" />
      <circle cx="24" cy="23" r="11" fill="#ffbf18" stroke="none" />
      <path d="m17 23 5 5 10-11" />
    </>
  ),
  pm: (
    <>
      <rect x="5" y="6" width="38" height="36" rx="5" />
      <path d="M5 16h38M15 3v6m18-6v6" />
      <path fill="#ffbf18" d="M11 22h15v5H11zm11 9h15v5H22z" />
    </>
  ),
};

export function ServiceMark({ slug }: { slug: ServiceSlug }) {
  return (
    <svg
      width="46"
      height="46"
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {marks[slug]}
    </svg>
  );
}

export function ServiceGrid({ heading: Heading = "h3" }: { heading?: "h2" | "h3" }) {
  return (
    <div className="service-grid">
      {serviceList.map(({ slug, title, description }) => (
        <Link key={slug} href={`/services/${slug}`}>
          <div className="flex items-start justify-between">
            <ServiceMark slug={slug} />
            <Arrow />
          </div>
          <Heading>{title}</Heading>
          <p>{description}</p>
        </Link>
      ))}
    </div>
  );
}

export function WorkList({ featured = false }: { featured?: boolean }) {
  const Heading = featured ? "h3" : "h2";
  return (
    <div className="border-t border-stone-300">
      {(featured ? caseStudyList.slice(0, 3) : caseStudyList).map((study) => (
        <Link
          key={study.slug}
          href={`/case-studies/${study.slug}`}
          className="group grid items-start gap-4 border-b border-stone-300 py-8 md:grid-cols-[1fr_1fr_auto] md:gap-12"
        >
          <div>
            <CaseStudyStatusBadge status={study.status} tone="light" />
            <Heading className="mt-4 text-2xl leading-tight font-semibold tracking-[-.035em] text-balance">
              {study.title}
            </Heading>
          </div>
          <div className="text-stone-700">
            <p className="leading-relaxed">{study.tagline}</p>
            {!featured && <p className="mt-3 text-sm text-stone-600">{study.techStack.join(" · ")}</p>}
            <p className="mt-3 text-sm text-stone-600">
              {study.relatedServices.map((s) => services[s].title).join(" · ")}
            </p>
          </div>
          <span className="flex items-center gap-2 font-semibold md:size-12 md:justify-center md:rounded-full md:border md:border-stone-300 md:transition-colors md:group-hover:bg-amber-400">
            <span className="md:sr-only">Read case study</span>
            <Arrow />
          </span>
        </Link>
      ))}
    </div>
  );
}

export function ContactStrip() {
  return (
    <section className="site-section bg-[#ffbf18]">
      <div className="site-width flex flex-wrap items-center justify-between gap-6">
        <div>
          <h2 className="site-heading">What’s slowing your team down?</h2>
          <p className="mt-4 text-lg">Tell us about the work. We’ll reply within 24 hours.</p>
        </div>
        <Link className="site-button dark hover:outline" href="/contact">
          Book a consultation <Arrow />
        </Link>
      </div>
    </section>
  );
}
