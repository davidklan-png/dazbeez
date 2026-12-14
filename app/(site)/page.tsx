import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Arrow } from "@/components/site-brand";
import { ContactStrip, ServiceGrid, WorkList } from "@/components/site-content";
import styles from "./home.module.css";

export const metadata: Metadata = {
  title: "Dazbeez — AI, Automation & Data Consulting",
  description:
    "Better hives make better bees. Dazbeez builds AI tools, automated workflows and traceable data systems for teams in Japan.",
  alternates: { canonical: "/" },
};

const processSteps = [
  ["Discovery call", "In 30 minutes, we walk through the work and identify where your team loses time."],
  ["Proposal", "We agree on a fixed scope, the deliverables and a timeline."],
  ["Build & test", "We deliver in stages, test as we go and check in with your team each week."],
  ["Handover", "Your team gets the documentation, operating instructions and 30 days of support."],
];

function Honeybee() {
  return (
    <div className={styles.art} aria-hidden="true">
      <svg viewBox="0 0 600 540" fill="none" className={styles.flight}>
        <circle cx="306" cy="270" r="207" fill="#ffbf18" />
        <g stroke="#aca99e" strokeWidth=".8">
          <circle cx="306" cy="270" r="247" strokeDasharray="3 5" />
          <path d="M306 8v524M44 270h524M114 78l384 384M114 462 498 78" strokeDasharray="2 6" />
        </g>
        <path
          d="M86 90h16m-8-8v16m406 344h16m-8-8v16M86 442h16m-8-8v16M500 90h16m-8-8v16"
          stroke="#626158"
          strokeWidth="1.5"
        />
        <path
          d="M463 396C554 472 665 339 575 330C509 323 530 494 793 413"
          stroke="#272721"
          strokeWidth="2"
          strokeDasharray="6 7"
          strokeLinecap="round"
        />
      </svg>
      <Image
        src="/illustrations/honeybee.webp"
        alt=""
        width={1536}
        height={1024}
        priority
        className={styles.bee}
      />
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="site-page">
      <section className={`site-width ${styles.hero}`}>
        <div className={styles.intro}>
          <p className="site-label">AI, Automation &amp; Data Consulting</p>
          <h1>
            Better hives make
            <br />
            <em>
              better{" "}
              <span>
                bees.
                <svg aria-hidden="true" viewBox="0 0 220 25" preserveAspectRatio="none">
                  <path d="M1 20Q62 -5 204 6l14 10Q110 5 6 25Z" fill="#ffb900" />
                </svg>
              </span>
            </em>
          </h1>
          <p className={styles.summary}>
            We help teams in Japan automate routine work, build AI tools and trace the data behind their
            decisions.
          </p>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-2 sm:gap-x-9">
            <Link href="/contact" className="site-button">
              Book a consultation <Arrow />
            </Link>
            <a href="#services" className="site-link">
              Our services <Arrow direction="down" />
            </a>
          </div>
        </div>
        <Honeybee />
      </section>

      <section id="services" className="site-section white scroll-mt-20">
        <div className="site-width">
          <div className="mb-8 flex items-center justify-between gap-3">
            <h2 className="site-heading">What we do</h2>
            <Link href="/services" className="site-link">
              All services <Arrow direction="right" />
            </Link>
          </div>
          <ServiceGrid />
        </div>
      </section>

      <section className="site-section site-width">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <h2 className="site-heading">Selected work</h2>
          <Link href="/case-studies" className="site-link">
            All work <Arrow direction="right" />
          </Link>
        </div>
        <WorkList featured />
      </section>

      <section className="site-section white">
        <div className="site-width">
          <h2 className="site-heading">How we work</h2>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {processSteps.map(([title, description], index) => (
              <li key={title} className="border-t border-stone-300 pt-5">
                <span className="font-mono text-sm text-stone-600">0{index + 1}</span>
                <h3 className="mt-3 mb-2 text-2xl font-semibold tracking-tight">{title}</h3>
                <p className="leading-relaxed text-stone-700">{description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <ContactStrip />
    </div>
  );
}
