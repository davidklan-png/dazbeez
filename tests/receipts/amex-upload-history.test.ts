// TASK-046 — the AMEX upload history shows what is stored, not only what the
// file declared.
//
// Why: the history printed the artifact's transaction_count — the number the
// CSV declared — next to a green "parsed" badge. An artifact can own fewer
// lines than its statement (an import that died partway, or identical charges
// collapsed before migration 0049), and that month read as healthy.
//
// Real SQLite (full migration chain) driving the actual listAmexArtifacts,
// then the actual page rendered to static markup with only its data, form and
// auth seams mocked. Merchants, counts and filenames are invented.

import test, { mock } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import type { AmexArtifactWithStoredLineCount as Artifact } from "@/lib/receipts/db";
import type { AmexArtifactImportStatus } from "@/lib/receipts/types";
import { amexFixture } from "./helpers/amex-sqlite";

// ─── The query ──────────────────────────────────────────────────────────────

test("listAmexArtifacts returns the lines each artifact actually owns, in one query", async () => {
  const f = amexFixture();
  const statements: string[] = [];
  const prepare = f.db.prepare.bind(f.db);
  f.db.prepare = (sql: string) => {
    statements.push(sql);
    return prepare(sql);
  };
  f.sql.exec(`
    INSERT INTO amex_statement_artifacts (id, statement_month, r2_key, sha256_hash, file_size_bytes,
      uploaded_by, uploaded_at, import_status, transaction_count, original_filename, created_at, updated_at) VALUES
      ('short',    '2026-12', 'k1', 's1', 1, 'fixture', 't', 'parsed',   3, 'SYNTH_2612.csv', 't', 't'),
      ('complete', '2026-11', 'k2', 's2', 1, 'fixture', 't', 'parsed',   2, 'SYNTH_2611.csv', 't', 't'),
      ('replaced', '2026-10', 'k3', 's3', 1, 'fixture', 't', 'replaced', 2, 'SYNTH_2610.csv', 't', 't'),
      ('failed',   '2026-09', 'k4', 's4', 1, 'fixture', 't', 'failed',   4, 'SYNTH_2609.csv', 't', 't'),
      ('legacy',   '2026-08', 'k5', 's5', 1, 'fixture', 't', 'parsed',   NULL, 'SYNTH_2608.csv', 't', 't');
    INSERT INTO amex_statement_lines (id, statement_month, transaction_date, merchant, amount_minor, raw_json,
      created_at, statement_artifact_id) VALUES
      ('s1', '2026-12', '2026-12-01', 'SYNTH A', 100, '{}', 't', 'short'),
      ('s2', '2026-12', '2026-12-02', 'SYNTH B', 200, '{}', 't', 'short'),
      ('c1', '2026-11', '2026-11-01', 'SYNTH C', 300, '{}', 't', 'complete'),
      ('c2', '2026-11', '2026-11-02', 'SYNTH D', 400, '{}', 't', 'complete'),
      ('orphan', '2026-11', '2026-11-03', 'SYNTH E', 500, '{}', 't', NULL);
  `);

  const rows = await f.writers.listAmexArtifacts();

  assert.deepEqual(
    rows.map((r) => [r.statement_month, r.import_status, r.transaction_count, r.stored_line_count]),
    [
      ["2026-12", "parsed", 3, 2], // short: one declared charge is not stored
      ["2026-11", "parsed", 2, 2], // complete
      ["2026-10", "replaced", 2, 0], // handed its lines to the newer upload
      ["2026-09", "failed", 4, 0], // never imported
      ["2026-08", "parsed", null, 0], // legacy row that declared no count
    ],
  );
  // The base columns come back untouched alongside the new field.
  assert.deepEqual(
    [rows[0]!.id, rows[0]!.original_filename, rows[0]!.sha256_hash],
    ["short", "SYNTH_2612.csv", "s1"],
  );
  assert.equal(statements.length, 1, "one query for the whole list, not one per artifact");
});

// ─── The page ───────────────────────────────────────────────────────────────

let artifacts: Artifact[] = [];
mock.module("@/lib/receipts/db", {
  namedExports: { listAmexLines: async () => [], listAmexArtifacts: async () => artifacts },
});
mock.module("@/components/receipts/amex-import-form", {
  namedExports: { AmexImportForm: () => null },
});
mock.module("@/lib/receipts/auth-request", {
  namedExports: { assertReceiptsPageAccess: async () => {} },
});

function artifact(
  id: string,
  statement_month: string,
  import_status: AmexArtifactImportStatus,
  transaction_count: number | null,
  stored_line_count: number,
): Artifact {
  return {
    id,
    statement_month,
    import_status,
    transaction_count,
    stored_line_count,
    original_filename: `${id}.csv`,
    r2_key: `amex/${id}`,
    sha256_hash: id,
    payment_due_date: null,
    card_name: null,
    mime_type: "text/csv",
    encoding: null,
    file_size_bytes: 1,
    uploaded_by: "fixture",
    uploaded_at: "t",
    row_count: null,
    statement_total_amount_cents: null,
    parsed_total_amount_cents: null,
    validation_errors_json: null,
    created_at: "t",
    updated_at: "t",
  };
}

async function renderHistory(...rows: Artifact[]): Promise<string> {
  artifacts = rows;
  const { default: AmexPage } = await import("@/app/(receipt-system)/receipts/amex/page");
  return renderToStaticMarkup(await AmexPage({ searchParams: Promise.resolve({}) }));
}

/** The history row whose file link is `${id}.csv`, or the test fails. */
const rowOf = (html: string, id: string): string =>
  html.split("<tr").find((chunk) => chunk.includes(`${id}.csv`)) ??
  assert.fail(`no upload-history row for ${id}`);

test("a short parsed row shows what is stored, in amber, and is badged incomplete", async () => {
  const html = await renderHistory(
    artifact("short", "2026-12", "parsed", 27, 26),
    artifact("interrupted", "2026-11", "uploaded", 27, 0),
  );
  const short = rowOf(html, "short");
  assert.match(
    short,
    /<span class="whitespace-nowrap text-amber-600">26 of 27<span class="sr-only"> lines stored<\/span><\/span>/,
  );
  assert.match(short, /bg-amber-100 text-amber-800">incomplete</);
  assert.doesNotMatch(short, /parsed/);

  // An interrupted import is short too, so its count is split the same way,
  // but only a parsed row is relabelled — this one keeps its real status.
  const interrupted = rowOf(html, "interrupted");
  assert.match(
    interrupted,
    /<span class="whitespace-nowrap text-amber-600">0 of 27<span class="sr-only"> lines stored<\/span><\/span>/,
  );
  assert.match(interrupted, /bg-gray-100 text-gray-600">uploaded</);
  assert.doesNotMatch(interrupted, /incomplete|parsed/);
});

test("a complete parsed row keeps the plain number and the green parsed badge", async () => {
  const row = rowOf(await renderHistory(artifact("complete", "2026-11", "parsed", 27, 27)), "complete");
  assert.match(row, /<td class="px-3 py-2 text-gray-700">27<\/td>/);
  assert.match(row, /bg-green-100 text-green-700">parsed</);
  assert.doesNotMatch(row, / of |sr-only/);
});

test("failed and replaced rows keep the declared count and their own badge", async () => {
  const html = await renderHistory(
    artifact("replaced", "2026-10", "replaced", 27, 0),
    artifact("failed", "2026-09", "failed", 27, 0),
  );
  const replaced = rowOf(html, "replaced");
  assert.match(replaced, /<td class="px-3 py-2 text-gray-700">27<\/td>/);
  assert.match(replaced, /bg-yellow-100 text-yellow-700">replaced</);
  assert.doesNotMatch(replaced, / of |incomplete|sr-only/);
  const failed = rowOf(html, "failed");
  assert.match(failed, /<td class="px-3 py-2 text-gray-700">27<\/td>/);
  assert.match(failed, /bg-red-100 text-red-700">failed</);
  assert.doesNotMatch(failed, / of |incomplete|sr-only/);
});
