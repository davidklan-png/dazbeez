import type { ServiceVariant } from "@/components/hex-icon";
import { pmExample } from "@/lib/pm-example";

export type ServiceSlug = ServiceVariant;

export type Service = {
  slug: ServiceSlug;
  title: string;
  description: string;
  fullDescription: string;
  useCases: string[];
  related: [ServiceSlug, ServiceSlug];
  example?: { href: string; title: string; tagline: string };
};

export const services: Record<ServiceSlug, Service> = {
  ai: {
    slug: "ai",
    title: "AI Integration",
    description:
      "Put AI to work on your documents and decisions — with citations, guardrails, and a person in the loop.",
    fullDescription:
      "We build AI into workflows where a wrong answer has a cost. That means grounding models in your own sources, checking their output with deterministic rules, and keeping a person accountable for the decisions that matter. Dazbeez Receipts runs a vision-language model locally to read Japanese receipts, with format checks as a guardrail and human review before anything is reconciled. JTES, our Japanese tax research system, is in development: it answers only from official NTA and e-Gov sources, attaches a citation to every claim, and declines to answer when the evidence is thin.",
    useCases: [
      "Document extraction from Japanese receipts, invoices and forms, with deterministic validation",
      "Local or private model deployment when data must stay inside your environment",
      "Citation-backed answers over official and internal sources, with fail-closed behavior",
      "Human-reviewed drafting of recurring reports and summaries",
      "AI-assisted alert analysis and incident creation in operations",
      "Guardrails you can audit: confidence bands, review queues and decision logs",
    ],
    related: ["automation", "data"],
  },
  automation: {
    slug: "automation",
    title: "Automation",
    description:
      "Replace manual workflows with reliable pipelines that survive outages, log every step, and hand off cleanly.",
    fullDescription:
      "We automate the recurring work that eats a team's week, and design it to fail safely. Dazbeez Receipts captures from phone, desktop and email into a durable queue, so work waits out a processing outage instead of disappearing. The NFC networking card turns a tap into a stored contact, a real-time alert and a follow-up email without anyone typing anything. On an enterprise program, a PM team brain turns Microsoft and Atlassian updates into a drafted weekly status report that a person reviews before it goes out.",
    useCases: [
      "Store-and-forward pipelines with durable queues and visible processing states",
      "Status-report automation from Jira, Confluence, SharePoint and Microsoft 365 updates",
      "Lead capture and follow-up: logged events, real-time alerts and acknowledgment email",
      "Monitoring automation and alert triage within an operations scope",
      "Edge-hosted workflows on Cloudflare with no server to babysit",
      "Runbooks and handover so your team can operate what we build",
    ],
    related: ["ai", "data"],
  },
  data: {
    slug: "data",
    title: "Data Management",
    description:
      "Structure, version, and audit your data so every number can be traced and reproduced — years later.",
    fullDescription:
      "Good data work is mostly lineage: knowing where every number came from and being able to produce it again. Keibamon keeps every source load as an immutable snapshot and builds point-in-time features, so its backtests never see the future. Shroom Hunter publishes Japan's public fungi records through a deterministic, validated build. Dazbeez Receipts keeps every original immutable, records retention metadata, and ships its accountant package with a SHA-256 manifest that shows nothing changed after close.",
    useCases: [
      "Immutable source snapshots and versioned, reproducible pipelines",
      "Point-in-time features and leak-free backtesting",
      "Schema validation at every pipeline step",
      "Retention-aware storage for Japanese accounting records",
      "Export packages with integrity manifests your accountant or auditor can verify",
      "Analytics on DuckDB, Polars and Parquet — fast without a warehouse bill",
    ],
    related: ["governance", "ai"],
  },
  governance: {
    slug: "governance",
    title: "Governance",
    description:
      "Establish data policies, compliance frameworks, and privacy controls that protect your business under Japanese law.",
    fullDescription:
      "We design governance frameworks aligned to Japan's Act on the Protection of Personal Information (APPI), covering data retention policies, cross-border transfer assessments, OAuth identity governance, and security hardening. Our approach treats compliance as an engineering discipline — auditable, testable, and integrated into your development workflow from day one. In Shroom Hunter, a reviewed list of sensitive species is enforced inside the build itself, so a disclosure rule cannot be skipped by accident.",
    useCases: [
      "APPI-compliant privacy policy design for Japanese companies",
      "Data retention framework aligned to statutory requirements (7-year accounting, 90-day logs)",
      "Cross-border data transfer assessment under Article 28 of the APPI",
      "Security hardening: CORS allowlisting, rate limiting, and input validation",
      "OAuth 2.0 identity governance for web and mobile applications",
      "Audit trail implementation with tamper-evident, compliance-ready logging",
    ],
    related: ["data", "ai"],
  },
  pm: {
    slug: "pm",
    title: "Project Management",
    description:
      "Deliver technical projects with precision — from greenfield builds to production-grade handoffs.",
    fullDescription:
      "We combine hands-on engineering with delivery discipline that fits the method your organization already uses — stage gates, SAFe increments, or PMP-style phase reviews. On an enterprise insurance program, that meant a BAU transfer run through verified runbooks, shadowing and reverse-shadowing before ownership moved, and a PM team brain that drafts the weekly status report so the project manager's time goes to decisions. The sample program charter below shows how we frame a program for a decision: measurable value, quarterly review gates, and a clear ask.",
    useCases: [
      "Program charters and decision decks with measurable outcomes and review gates",
      "Governance that fits your method: stage gates, SAFe PI planning, or PMP phase reviews",
      "Operational handover with verified runbooks, shadowing and reverse-shadowing",
      "RAID, scope, schedule and budget tracking with AI-drafted, human-reviewed status reports",
      "Coordination across vendors, internal teams and business units",
      "Production cutover planning and post-transfer feedback loops",
    ],
    related: ["automation", "governance"],
    example: {
      href: pmExample.href,
      title: pmExample.title,
      tagline:
        "A nine-slide decision deck: measurable mission, quarterly gates and governance that fits any delivery method.",
    },
  },
};

export const serviceList: Service[] = [
  services.ai,
  services.automation,
  services.data,
  services.governance,
  services.pm,
];

export const serviceSlugs: ServiceSlug[] = serviceList.map((s) => s.slug);

export function isServiceSlug(value: string | null | undefined): value is ServiceSlug {
  return !!value && value in services;
}
