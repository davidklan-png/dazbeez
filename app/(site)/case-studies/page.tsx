import type { Metadata } from "next";
import { ContactStrip, WorkList } from "@/components/site-content";

export const metadata: Metadata = {
  title: "Selected Work | Dazbeez",
  description:
    "Systems built for AI, automation, data and governance problems — each labeled with its real maturity.",
  alternates: { canonical: "/case-studies" },
};

export default function CaseStudiesPage() {
  return (
    <div className="site-page">
      <div className="site-section site-width">
        <header className="mb-12">
          <p className="site-label">Case studies</p>
          <h1 className="site-title">Selected work</h1>
          <p className="site-lead">
            Explore the problems behind each project, how we built the system and what changed for the people
            using it.
          </p>
        </header>
        <WorkList />
      </div>
      <ContactStrip />
    </div>
  );
}
