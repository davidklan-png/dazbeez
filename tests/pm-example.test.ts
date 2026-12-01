import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { caseStudies } from "@/lib/case-studies";
import { pmExample } from "@/lib/pm-example";
import { serviceList, services } from "@/lib/services";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("pmExample has exactly nine ordered slides with unique srcs", () => {
  assert.equal(pmExample.slides.length, 9);
  assert.deepEqual(
    pmExample.slides.map((slide) => slide.n),
    [1, 2, 3, 4, 5, 6, 7, 8, 9],
  );
  assert.equal(new Set(pmExample.slides.map((slide) => slide.src)).size, 9);
});

test("every slide src, the pdfHref and the ogImage exist as files under public/", () => {
  for (const path of [...pmExample.slides.map((slide) => slide.src), pmExample.pdfHref, pmExample.ogImage]) {
    assert.ok(path.startsWith("/"), `${path} must be root-relative`);
    assert.ok(existsSync(join(root, "public", path)), `${path} is missing from public/`);
  }
});

test("every slide has a non-empty title and summary", () => {
  for (const slide of pmExample.slides) {
    assert.ok(slide.title.trim().length > 0, `slide ${slide.n} title is empty`);
    assert.ok(slide.summary.trim().length > 0, `slide ${slide.n} summary is empty`);
  }
});

test("only the Project Management service links to the example", () => {
  assert.equal(services.pm.example?.href, pmExample.href);
  assert.equal(services.pm.example?.title, pmExample.title);
  assert.deepEqual(
    serviceList.filter((service) => service.example !== undefined).map((service) => service.slug),
    ["pm"],
  );
});

test("the example is not listed as a case study", () => {
  assert.equal(pmExample.href in caseStudies, false);
});

test("no app route sets dynamicParams = false while OpenNext has no incremental cache", () => {
  // open-next.config.ts uses defineCloudflareConfig({}) — no incremental cache —
  // so prerendered pages render on demand and a fallback:false route 404s in
  // production on every cache miss (/services/pm/example, PR #221).
  const offenders: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(tsx?|jsx?)$/.test(entry.name) && /export\s+const\s+dynamicParams\s*=\s*false/.test(readFileSync(full, "utf8"))) {
        offenders.push(full);
      }
    }
  };
  walk(join(root, "app"));
  assert.deepEqual(offenders, []);
});
