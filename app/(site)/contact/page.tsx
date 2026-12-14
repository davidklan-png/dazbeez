import type { Metadata } from "next";
import { ContactForm } from "@/components/contact-form";
import { normalizeMessagePrefill } from "@/lib/contact-prefill";
import { isServiceSlug, services } from "@/lib/services";

export const metadata: Metadata = {
  title: "Contact — Dazbeez",
  description:
    "Tell us about the outcome you need and the constraints you're working under. We reply within 24 hours.",
  alternates: { canonical: "/contact" },
};

type SearchParams = Promise<{ service?: string | string[]; message?: string | string[] }>;

export default async function ContactPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const raw =
    typeof sp.service === "string" ? sp.service : Array.isArray(sp.service) ? sp.service[0] : undefined;
  const preselected = isServiceSlug(raw) ? raw : "";
  const preselectedTitle = preselected ? services[preselected].title : "";
  const defaultMessage = normalizeMessagePrefill(sp.message);

  return (
    <div className="site-page">
      <div className="site-width site-section grid items-start gap-9 lg:grid-cols-[.85fr_1.15fr] lg:gap-16">
        <header>
          <p className="site-label">Contact</p>
          <h1 className="site-title">
            {preselectedTitle ? `Let’s talk about ${preselectedTitle}.` : "Let’s talk about your project."}
          </h1>
          <p className="site-lead">
            What would you like to change about how your team works? We’ll reply within 24 hours.
          </p>
          <a className="site-link mt-5 underline underline-offset-4" href="mailto:hello@dazbeez.com">
            hello@dazbeez.com
          </a>
          <p className="text-sm text-stone-600">Based in Japan · Remote-first</p>
        </header>
        <ContactForm
          key={JSON.stringify([preselected, defaultMessage])}
          defaultService={preselected}
          defaultMessage={defaultMessage}
          source={preselected ? `service:${preselected}` : undefined}
        />
      </div>
    </div>
  );
}
