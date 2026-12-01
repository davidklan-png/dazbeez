import type { ServiceSlug } from "@/lib/services";

export type CaseStudySlug =
  | "receipt-classification"
  | "enterprise-ai-enablement"
  | "keibamon"
  | "networking-card"
  | "shroom-hunter";

export type CaseStudyStatus = "Production" | "Production + pilot" | "Pilot" | "Live";

export type CaseStudy = {
  slug: CaseStudySlug;
  title: string;
  tagline: string;
  client: string;
  status: CaseStudyStatus;
  problem: string;
  solution: string;
  outcome: string;
  techStack: string[];
  relatedServices: ServiceSlug[];
  link?: { label: string; href: string };
};

export const caseStudies: Record<CaseStudySlug, CaseStudy> = {
  "receipt-classification": {
    slug: "receipt-classification",
    title: "Dazbeez Receipts — Capture, Reconcile, Close",
    tagline: "Photo-first receipt capture, local vision AI and AMEX reconciliation, ending in an audit-ready monthly close",
    client: "Dazbeez (internal product)",
    status: "Production",
    problem:
      "Month close used to start with a scavenger hunt. Many paper receipts were compressed into one monthly scan, matching against the AMEX statement happened late and from memory, and the final package was a folder of files with little evidence of integrity. Each receipt’s individual history was lost the moment it was scanned.",
    solution:
      "Every receipt now becomes its own immutable record, captured by phone photo, desktop upload, or an email forwarded to the receipts inbox. Originals land in Cloudflare R2, workflow state in D1, and extraction is queued durably, so a capture is never lost while the processing machine is offline. A vision-language model running locally on a Mac (MLX) reads each image, with deterministic parsing as a guardrail, and Japanese qualified-invoice registration numbers are normalized and format-checked. A person confirms merchant, amount, category and attendees, then AMEX lines are matched with confidence bands and explicit confirmation — never silently.",
    outcome:
      "Capture, processing, review and reconciliation are separate, visible states. The month cannot be finalized while required work remains, and the accountant package ships as CSV with retention metadata and a SHA-256 manifest, so its integrity can be checked. The module runs in production with users behind sign-in; everything shown publicly uses synthetic data.",
    techStack: [
      "Cloudflare Workers",
      "Cloudflare R2",
      "Cloudflare D1",
      "Cloudflare Queues",
      "Local MLX vision model",
      "Clerk auth",
      "SHA-256 export manifest",
      "TypeScript",
    ],
    relatedServices: ["ai", "data"],
    link: {
      label: "Read the full product write-up",
      href: "https://kinokoholic.com/projects/receipt-classification-and-matching-system/",
    },
  },

  "enterprise-ai-enablement": {
    slug: "enterprise-ai-enablement",
    title: "Enterprise Monitoring, BAU Transition & PM Team Brain",
    tagline: "AI-assisted monitoring, a staged operations handover, and a pilot that turns project updates into human-reviewed status reports",
    client: "Insurance operator in Japan",
    status: "Production + pilot",
    problem:
      "A large, regulated insurance operation needed three things at once: stronger monitoring across its business applications, a controlled transfer of Japan BAU work to a global operations team, and relief for project managers who spent their week collecting updates from Microsoft and Atlassian tools and assembling status reports by hand.",
    solution:
      "Two complementary systems. The monitoring scope spans 60 business applications, covering URL and synthetic checks, centralized logging and recovery procedures; within it, AI in production helps create monitoring automation, analyze alerts and open incidents. The BAU transfer runs as a staged handover — discovery, verified runbooks, shadowing, then reverse-shadowing — with readiness evidence required before ownership moves. Alongside it, a pilot PM team brain parses Microsoft and Atlassian updates, tags them as objectives, key results, workstreams, tasks, owners, risks and issues, shows them on a dashboard, and drafts the weekly status report for senior management.",
    outcome:
      "Better operational visibility, and a handover that is demonstrated in practice rather than just documented — the transfer is still in progress and gated on readiness evidence. Status reporting has become supporting work: the team brain drafts, a person reviews and approves every report before it goes out, and the project manager’s time goes back to decisions and removing blockers.",
    techStack: [
      "URL & synthetic monitoring",
      "Centralized logging",
      "AI alert analysis",
      "Microsoft APIs",
      "Atlassian APIs",
      "React dashboard",
      "Confluence & SharePoint",
      "Human-reviewed LLM drafting",
    ],
    relatedServices: ["automation", "pm"],
  },

  keibamon: {
    slug: "keibamon",
    title: "Keibamon — Point-in-Time Racing Data Platform",
    tagline: "A local-first data and ML platform where every backtest sees only what was knowable at the time",
    client: "Own product",
    status: "Pilot",
    problem:
      "Research on Japanese horse racing (JRA and NAR) is a hard data problem: sources change and are revised after the fact, features quietly leak future information into the past, and a backtest that looks brilliant is often just a pipeline that peeked. Any conclusion is only as good as the data lineage behind it.",
    solution:
      "Every source load is kept as an immutable snapshot in Parquet. Features are built point-in-time, so each one uses only data that existed before the race, and models are evaluated with walk-forward tests that never train on the future. Odds are captured on their own path. Dagster orchestrates the pipeline, Pandera enforces schemas at each step, DuckDB and Polars do the heavy lifting, MLflow records every experiment, and a FastAPI service feeds a React/TypeScript analysis app.",
    outcome:
      "A reproducible research platform: any result can be traced back to the exact snapshots and features that produced it, and re-run. Keibamon is in a pilot with test users. It is a research and analysis tool, not a betting service — the value is trustworthy, leak-free analysis, not a promise about outcomes.",
    techStack: [
      "Python",
      "Parquet",
      "DuckDB",
      "Polars",
      "Dagster",
      "Pandera",
      "MLflow",
      "FastAPI",
      "React / TypeScript",
    ],
    relatedServices: ["data", "ai"],
    link: { label: "Visit keibamon.com", href: "https://keibamon.com" },
  },

  "networking-card": {
    slug: "networking-card",
    title: "Dazbeez Networking Card",
    tagline: "NFC card taps that become saved contacts, logged engagement and automatic follow-up",
    client: "Dazbeez (internal product)",
    status: "Live",
    problem:
      "Paper business cards from networking events go stale within days: the contact goes unsaved, follow-ups get missed, and there is no way to tell which event or conversation produced a warm lead. Existing digital card tools are either one-way (just a link) or too high-friction for a standing conversation at an event.",
    solution:
      "Built hi.dazbeez.com on Cloudflare Pages Functions and D1. Each card carries a random token, and every tap is logged before any sign-in, so interest is measured even when nobody registers. The visitor can save David’s vCard immediately, then register with one-tap Google sign-in or a short manual form; LinkedIn is offered as a link to connect, not as a sign-in step. A per-page nonce binds the Google credential to the card and the session, protecting the flow against CSRF and replay. Each capture is stored in D1, triggers a Discord alert, and sends an acknowledgment email with a link back to dazbeez.com.",
    outcome:
      "Every tap produces a timestamped record, and every registration keeps its sign-in method and source card. The same physical card works across events without reprinting, and follow-up starts automatically instead of depending on someone typing a business card into a phone.",
    techStack: [
      "Cloudflare Pages Functions",
      "Cloudflare D1",
      "Google Identity Services",
      "Resend (transactional email)",
      "Discord webhooks",
      "NFC tags / QR codes",
      "vCard (RFC 6350)",
    ],
    relatedServices: ["automation", "data"],
    link: { label: "See how the card works", href: "/business-card" },
  },

  "shroom-hunter": {
    slug: "shroom-hunter",
    title: "Shroom Hunter — Governed Public-Data Pipeline",
    tagline: "Every GBIF fungi record for Japan, published through a reviewed masking gate and a validated, deterministic build",
    client: "Own product · public data",
    status: "Live",
    problem:
      "Open biodiversity data is valuable and messy: duplicate records, inconsistent scientific and Japanese names, uneven location precision, and some species whose exact locations should not be broadcast — commercially sought-after mushrooms and Red List species among them. Publishing it raw would be both unreliable and irresponsible.",
    solution:
      "A deterministic pipeline takes the GBIF records for Japan (about 341,000 records across roughly 12,000 species), deduplicates them, resolves accepted names, synonyms and Japanese names, and applies a reviewed, species-level masking list before anything is mapped. The roughly 146,000 records that carry coordinates are assigned to a 10 km grid, species bundles are built, and each publish is validated before it replaces the live data.",
    outcome:
      "A live public dashboard with name search across scientific and Japanese names and month-by-month estimates, where every published square traces back to a reproducible build and species on the reviewed mask never reach the public map. The same pattern — reviewed rules enforced as code, validated before release — applies to any dataset that mixes public value with disclosure risk.",
    techStack: [
      "GBIF occurrence data",
      "Python pipeline",
      "Species-level masking gate",
      "10 km grid mesh",
      "Validated publish",
      "Static JSON bundles",
    ],
    relatedServices: ["data", "governance"],
    link: { label: "Open the live dashboard", href: "https://kinokoholic.com/kinokomon/" },
  },
};

export const caseStudyList: CaseStudy[] = [
  caseStudies["receipt-classification"],
  caseStudies["enterprise-ai-enablement"],
  caseStudies.keibamon,
  caseStudies["networking-card"],
  caseStudies["shroom-hunter"],
];

export const caseStudySlugs: CaseStudySlug[] = caseStudyList.map((c) => c.slug);

export function isCaseStudySlug(value: string | null | undefined): value is CaseStudySlug {
  return !!value && value in caseStudies;
}

export function caseStudiesByService(service: ServiceSlug): CaseStudy[] {
  return caseStudyList.filter((c) => c.relatedServices.includes(service));
}
