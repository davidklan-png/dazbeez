import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { CaseStudyStatus } from "@/lib/case-studies";
import { caseStudyList, caseStudies } from "@/lib/case-studies";
import { services, serviceSlugs } from "@/lib/services";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// `satisfies` ties this list to the union: a status added to CaseStudyStatus
// without being listed here fails the typecheck.
const statuses = {
  Production: true,
  "Production + pilot": true,
  Pilot: true,
  Live: true,
} satisfies Record<CaseStudyStatus, true>;

// Claims the 2026-12-01 audit found to be invented, retired, or contradicted by the code.
const bannedClaims = [
  /\d+\s?%/,
  /moneyforward/i,
  /cloud vision/i,
  /official registry/i,
  /patient/i,
  /openclaw/i,
  /bountymon/i,
  /bio_hp/i,
  /tax advisory firm/i,
  /ceremony/i,
  /JTES is live/i,
];

test("case studies are listed in the approved order", () => {
  assert.deepEqual(
    caseStudyList.map((study) => study.slug),
    ["receipt-classification", "enterprise-ai-enablement", "keibamon", "networking-card", "shroom-hunter"],
  );
});

test("every study has a known status and points only at real services", () => {
  for (const study of caseStudyList) {
    assert.ok(study.status in statuses, `${study.slug}: "${study.status}" is not a CaseStudyStatus`);
    for (const slug of study.relatedServices) {
      assert.ok(serviceSlugs.includes(slug), `${study.slug}: unknown service "${slug}"`);
    }
  }
});

test("public copy carries no invented metric, retired client or contradicted stack claim", () => {
  const copy = JSON.stringify({ caseStudies, services });
  for (const banned of bannedClaims) {
    assert.equal(banned.test(copy), false, `${banned} still matches the public copy`);
  }
});

test("retired case-study URLs are redirected", () => {
  const source = readFileSync(join(root, "next.config.ts"), "utf8");
  assert.ok(source.includes("/case-studies/ceremony-scripts"), "ceremony-scripts redirect missing");
  assert.ok(source.includes("/case-studies/japanese-tax-expert"), "japanese-tax-expert redirect missing");
});

test("sitemap lists every case study and neither retired slug", () => {
  const source = readFileSync(join(root, "app/sitemap.ts"), "utf8");
  for (const { slug } of caseStudyList) {
    assert.ok(source.includes(`https://dazbeez.com/case-studies/${slug}`), `${slug} missing from sitemap`);
  }
  assert.equal(source.includes("ceremony-scripts"), false);
  assert.equal(source.includes("japanese-tax-expert"), false);
});
