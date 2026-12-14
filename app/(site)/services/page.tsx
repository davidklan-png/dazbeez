import type { Metadata } from "next";
import { ContactStrip, ServiceGrid } from "@/components/site-content";

export const metadata: Metadata = {
  title: "Services — Dazbeez",
  description:
    "Five disciplines — AI Integration, Automation, Data Management, Governance, Project Management — built to combine.",
  alternates: {
    canonical: "/services",
  },
};

export default function ServicesPage() {
  return (
    <div className="site-page">
      <div className="site-section site-width">
        <header className="mb-12">
          <p className="site-label">Services</p>
          <h1 className="site-title">What we do</h1>
          <p className="site-lead">
            Start with one part of your workflow. We can help with the tools, the data behind them and the
            people who will run them.
          </p>
        </header>
        <ServiceGrid heading="h2" />
      </div>
      <ContactStrip />
    </div>
  );
}
