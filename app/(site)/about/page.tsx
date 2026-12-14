import type { Metadata } from "next";
import Link from "next/link";
import { Arrow } from "@/components/site-brand";
import { ContactStrip } from "@/components/site-content";

export const metadata: Metadata = {
  title: "About — Dazbeez",
  description:
    "Meet David Klan, the consultant behind Dazbeez: production AI, automation, and data systems for Japanese regulatory environments.",
  alternates: {
    canonical: "/about",
  },
};

const openProjects = [
  "AI integration for Japanese document workflows",
  "Data governance audits for APPI and cross-border transfer risk",
  "Automation projects that reduce SaaS costs with self-hosted workflows",
];

export default function AboutPage() {
  return (
    <div className="site-page">
      <div className="site-section site-width">
        <p className="site-label">About Dazbeez</p>
        <h1 className="site-title">David Klan</h1>
        <p className="site-lead">AI, automation and data consultant based in Japan.</p>
        <div className="mt-12 grid items-start gap-10 border-t border-stone-300 pt-10 lg:grid-cols-[1.6fr_1fr] lg:gap-20">
          <div className="max-w-2xl space-y-6 text-lg leading-relaxed text-stone-700">
            <p>
              I started as a software engineer. Today I work with teams that need software they can explain,
              recover and maintain themselves, often in both Japanese and English.
            </p>
            <p>
              I build AI tools that show where an answer came from, automate tasks that take hours every week
              and help businesses manage personal data under Japan’s privacy rules.
            </p>
            <p>
              I work remotely and prefer projects with a clear scope. We agree on the deliverables up front,
              then I work with your team to build, test and document the system.
            </p>
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
              <Link href="/case-studies" className="site-button dark">
                See my work <Arrow />
              </Link>
              <a
                href="https://www.linkedin.com/in/david-klan"
                target="_blank"
                rel="noopener noreferrer"
                className="site-link"
              >
                Connect on LinkedIn <Arrow />
              </a>
            </div>
          </div>
          <aside className="rounded-2xl border border-stone-200 bg-white p-6 md:p-9">
            <h2 className="site-label">Currently accepting</h2>
            <ul className="mt-4 divide-y divide-stone-200">
              {openProjects.map((project) => (
                <li key={project} className="py-4 leading-relaxed last:pb-0">
                  {project}
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
      <ContactStrip />
    </div>
  );
}
