// TASK-045 — identical AMEX charges stay separate lines, and a statement that
// is not fully stored is refused.
//
// Why (migration 0049): a statement can list the same date/merchant/amount
// twice — an outbound and a return ticket. The no-reference line identity ended
// at cardholder_name, so the second charge hit the first one's unique index and
// ON CONFLICT DO UPDATE overwrote it. The import answered 200, the artifact
// earned 'parsed', and the month sat one line short: nothing compared the
// stored lines with the statement.
//
// Real SQLite (full migration chain, FKs ON, db.batch = one transaction)
// driving the ACTUAL import and sign-off routes through the amex-sqlite
// harness. Merchants, amounts and cardholders are invented.

import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { withOccurrences } from "@/lib/receipts/db";
import type { ImportAmexLineInput } from "@/lib/receipts/types";
import { amexFixture } from "./helpers/amex-sqlite";

type Fixture = ReturnType<typeof amexFixture>;
type Row = Record<string, string | number | null>;
type CsvRow = [date: string, merchant: string, amount: number];

const MONTH = "2026-11";
const TICKET: CsvRow = ["2026/10/02", "SYNTH RAIL", 2750];
const OTHER: CsvRow = ["2026/10/03", "SYNTH STORE", 3300];
const THIRD: CsvRow = ["2026/10/04", "SYNTH CAFE", 880];

/** Netアンサー-shaped CSV (same shape as amex-replace-retire.test.ts). `card`
 *  is statement metadata only: a different card name changes the file's sha
 *  without changing a line or an identity. */
function csvText(rows: CsvRow[], card = "TestCard"): string {
  const total = rows.reduce((sum, r) => sum + r[2], 0);
  return [
    `カード名称,${card}`,
    "お支払日,2026/11/07",
    `今回ご請求額,${total}`,
    "利用日,ご利用店名及び商品名,本人・家族区分,支払区分名称,締前入金区分,利用金額,備考",
    ",ご利用者名:Test Cardholder 様,1,,,,",
    ...rows.map((r) => `${r[0]},${r[1]},1,1回,,${r[2]},`),
  ].join("\n");
}
const csv = (rows: CsvRow[], card?: string): File =>
  new File([csvText(rows, card)], "SYNTHETIC.csv", { type: "text/csv" });
const sha256 = (text: string): string => createHash("sha256").update(text).digest("hex");

type ImportBody = {
  ok: boolean;
  error?: string;
  message?: string;
  duplicate?: boolean;
  artifactId?: string;
  inserted?: number;
  updated?: number;
  unchanged?: number;
  protectedTripConflicts?: { lineId: string }[];
};
const importBody = (res: Response): Promise<ImportBody> => res.json() as Promise<ImportBody>;

async function postImport(f: Fixture, file: File): Promise<Response> {
  const route = f.load<typeof import("@/app/api/receipts/amex/import/route.ts")>(
    "app/api/receipts/amex/import/route.ts",
  );
  const data = new FormData();
  data.set("file", file);
  data.set("statementMonth", MONTH);
  data.set("replaceConfirmed", "true");
  return route.POST(
    new Request("https://fixture.invalid/api/receipts/amex/import", { method: "POST", body: data }),
  );
}

async function postSignoff(f: Fixture): Promise<Response> {
  const route = f.load<typeof import("@/app/api/receipts/reconcile/finalize/route")>(
    "app/api/receipts/reconcile/finalize/route.ts",
  );
  return route.POST(
    new Request("https://fixture.invalid/api/receipts/reconcile/finalize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ month: MONTH }),
    }),
  );
}

const LINE_COLUMNS =
  "id, merchant, amount_minor, occurrence, match_status, matched_receipt_id, receipt_status, statement_artifact_id";
/** Every stored line of the month, in a stable order (copy 1 before copy 2). */
const lines = (f: Fixture): Row[] =>
  f.all(`SELECT ${LINE_COLUMNS} FROM amex_statement_lines ORDER BY merchant, occurrence`);
const pick = (row: Row, keys: string[]): Row => Object.fromEntries(keys.map((k) => [k, row[k]]));
const artifactStatuses = (f: Fixture) =>
  f.all("SELECT import_status FROM amex_statement_artifacts ORDER BY created_at, rowid").map(
    (r) => r.import_status,
  );
const storedTotal = (f: Fixture): number =>
  Number(f.get("SELECT SUM(amount_minor) AS total FROM amex_statement_lines").total);
/** Confirmed trip (operator trips are born confirmed) holding one member line. */
function protectLine(f: Fixture, tripId: string, linkId: string, lineId: string): void {
  f.trip(tripId);
  f.sql.exec(
    `UPDATE business_trip_reports SET status = 'confirmed' WHERE id = '${tripId}';
     INSERT INTO business_trip_report_lines (id, business_trip_report_id, amex_statement_line_id, created_at)
     VALUES ('${linkId}', '${tripId}', '${lineId}', 't');`,
  );
}

// ─── A. Identity gets an occurrence number ───────────────────────────────────

test("two identical charges import as two lines, and the import audit agrees with what is stored", async () => {
  const f = amexFixture();
  const res = await postImport(f, csv([TICKET, TICKET, OTHER]));
  const text = await res.clone().text();
  assert.equal(res.status, 200, text);
  const body = await importBody(res);

  // Before 0049 the second SYNTH RAIL charge hit the first one's unique index
  // and ON CONFLICT DO UPDATE overwrote it: two rows, ¥6050, a 200 response.
  const charges = f.all("SELECT merchant, amount_minor FROM amex_statement_lines ORDER BY merchant, rowid");
  assert.deepEqual(
    charges.map((l) => [l.merchant, l.amount_minor]),
    [["SYNTH RAIL", 2750], ["SYNTH RAIL", 2750], ["SYNTH STORE", 3300]],
  );
  assert.equal(storedTotal(f), 2750 * 2 + 3300);
  assert.deepEqual([body.inserted, body.updated, body.unchanged], [3, 0, 0], text);
  assert.deepEqual(
    JSON.parse(String(f.get("SELECT new_value_json FROM receipt_audit_log WHERE action = 'amex.imported'").new_value_json)),
    { inserted: 3, updated: 0, unchanged: 0 },
  );

  // Copy 1 and copy 2, numbered in statement order; an unrelated line is 1.
  const copies = f.all("SELECT occurrence FROM amex_statement_lines WHERE merchant = 'SYNTH RAIL' ORDER BY rowid");
  assert.deepEqual(copies.map((l) => l.occurrence), [1, 2]);
  assert.equal(
    f.get("SELECT occurrence AS occurrence FROM amex_statement_lines WHERE merchant = 'SYNTH STORE'").occurrence,
    1,
  );
});

test("re-importing the same charges keeps both ids and their reconciliation state: unchanged 2", async () => {
  const f = amexFixture();
  await postImport(f, csv([TICKET, TICKET]));
  const [copy1, copy2] = lines(f).map((l) => l.id);
  // The two copies carry different reconciliation state — both must survive.
  f.receipt("r-copy1", "reviewed", "AMEX");
  f.sql.exec(
    `UPDATE amex_statement_lines
        SET match_status = 'confirmed', receipt_status = 'matched', matched_receipt_id = 'r-copy1'
      WHERE id = '${copy1}';
     UPDATE amex_statement_lines
        SET match_status = 'no_receipt', receipt_status = 'no_receipt_required', receipt_missing_reason = 'second traveller'
      WHERE id = '${copy2}'`,
  );
  const stateOf = (): Row[] =>
    f.all(
      `SELECT id, occurrence, match_status, matched_receipt_id, receipt_status, receipt_missing_reason
       FROM amex_statement_lines ORDER BY merchant, occurrence`,
    );
  const stateBefore = stateOf();

  const res = await postImport(f, csv([TICKET, TICKET], "TestCard B")); // same lines, different file
  const text = await res.clone().text();
  assert.equal(res.status, 200, text);
  const body = await importBody(res);
  assert.deepEqual([body.inserted, body.updated, body.unchanged], [0, 0, 2], text);
  assert.deepEqual(lines(f).map((l) => l.id), [copy1, copy2]);

  // Same ids, occurrences and reconciliation state — and both re-homed to the
  // new artifact (statement_artifact_id is the only column that moved).
  assert.deepEqual(stateOf(), stateBefore);
  assert.deepEqual(
    lines(f).map((l) => l.statement_artifact_id),
    [body.artifactId, body.artifactId],
  );
});

test("live repair: a month that already lost a copy keeps its line, id and match state when the same file is re-imported", async () => {
  const file = csv([TICKET, TICKET]);
  // The month as migration 0048 left it: the artifact says 2 transactions,
  // ONE line is stored (the second charge overwrote nothing — it was never a
  // row), and that line is reconciled.
  const f = amexFixture(
    false,
    (sql) => {
      sql.exec(
        `INSERT INTO receipt_records
           (id, captured_at, captured_by, source, payment_path, merchant, amount_minor, status,
            original_r2_key, original_sha256, original_content_type, original_size_bytes, created_at, updated_at)
         VALUES ('r-live', 't', 'fixture', 'desktop_upload', 'AMEX', 'SYNTH RAIL', 2750, 'reviewed',
                 'synthetic/r-live', 'hash', 'image/png', 1, 't', 't');
         INSERT INTO amex_statement_artifacts
           (id, statement_month, r2_key, sha256_hash, file_size_bytes, uploaded_by, uploaded_at,
            import_status, transaction_count, statement_total_amount_cents, parsed_total_amount_cents,
            created_at, updated_at)
         VALUES ('artifact-live', '${MONTH}', 'amex-statements/live', '${sha256(csvText([TICKET, TICKET]))}',
                 1, 'fixture', 't', 'parsed', 2, 5500, 5500, 't', 't');
         INSERT INTO amex_statement_lines
           (id, statement_month, transaction_date, merchant, amount_minor, raw_json, created_at,
            statement_artifact_id, cardholder_name, match_status, receipt_status, matched_receipt_id)
         VALUES ('line-live', '${MONTH}', '2026-10-02', 'SYNTH RAIL', 2750, '{}', 't',
                 'artifact-live', 'Test Cardholder', 'confirmed', 'matched', 'r-live');`,
      );
    },
    "0049",
  );
  assert.equal(
    f.get("SELECT occurrence AS occurrence FROM amex_statement_lines WHERE id = 'line-live'").occurrence,
    1,
    "0049 leaves existing rows at the default — no UPDATE",
  );

  const res = await postImport(f, file); // same bytes → the sha branch heals
  assert.equal(res.status, 200, await res.clone().text());
  const body = await importBody(res);
  assert.equal(body.duplicate, true);
  assert.match(body.message ?? "", /completed in place/);
  assert.deepEqual([body.inserted, body.unchanged], [1, 0]);

  // The original row survives with its id and match state…
  assert.deepEqual(
    pick(f.get(`SELECT ${LINE_COLUMNS} FROM amex_statement_lines WHERE id = 'line-live'`), [
      "match_status",
      "matched_receipt_id",
      "receipt_status",
      "occurrence",
      "statement_artifact_id",
    ]),
    {
      match_status: "confirmed",
      matched_receipt_id: "r-live",
      receipt_status: "matched",
      occurrence: 1,
      statement_artifact_id: "artifact-live",
    },
  );
  // …and exactly one new, unmatched line exists for the copy that was lost.
  const added = f.all(`SELECT ${LINE_COLUMNS} FROM amex_statement_lines WHERE id != 'line-live'`);
  assert.equal(added.length, 1);
  assert.deepEqual(pick(added[0]!, ["match_status", "matched_receipt_id", "occurrence", "statement_artifact_id"]), {
    match_status: "unmatched",
    matched_receipt_id: null,
    occurrence: 2,
    statement_artifact_id: "artifact-live",
  });
  assert.equal(lines(f).length, 2);
  assert.equal(storedTotal(f), 5500);
  assert.deepEqual(artifactStatuses(f), ["parsed"]);
});

test("a corrected statement with one copy retires only copy 2 — unless a confirmed trip holds copy 2", async () => {
  const f = amexFixture();
  await postImport(f, csv([TICKET, TICKET]));
  const [copy1, copy2] = lines(f).map((l) => l.id);
  protectLine(f, "trip-protected", "link-2", String(copy2));

  // One copy in the new file is copy 1; copy 2 would be retired → refuse
  // before any mutation (no second artifact, both lines and the link intact).
  const blocked = await postImport(f, csv([TICKET], "TestCard B"));
  assert.equal(blocked.status, 409);
  const blockedBody = await importBody(blocked);
  assert.equal(blockedBody.ok, false);
  assert.deepEqual(blockedBody.protectedTripConflicts?.map((c) => c.lineId), [copy2]);
  assert.deepEqual(lines(f).map((l) => l.id), [copy1, copy2]);
  assert.deepEqual(artifactStatuses(f), ["parsed"]);

  // The operator detaches copy 2 and the trip holds copy 1 instead — the
  // copy the new file RETAINS. Now the replacement proceeds.
  f.sql.exec(
    `DELETE FROM business_trip_report_lines WHERE id = 'link-2';
     INSERT INTO business_trip_report_lines (id, business_trip_report_id, amex_statement_line_id, created_at)
     VALUES ('link-1', 'trip-protected', '${copy1}', 't');`,
  );
  const res = await postImport(f, csv([TICKET], "TestCard C"));
  assert.equal(res.status, 200, await res.clone().text());

  assert.deepEqual(lines(f).map((l) => [l.id, l.occurrence]), [[copy1, 1]], "only copy 2 was retired");
  assert.equal(
    f.get(`SELECT COUNT(*) AS n FROM business_trip_report_lines WHERE amex_statement_line_id = '${copy1}'`).n,
    1,
    "retained copy keeps its trip link",
  );
  assert.deepEqual(artifactStatuses(f), ["replaced", "parsed"]);
});

// KNOWN PRE-EXISTING DEFECT — not TASK-045's to fix (recorded in the task
// report). The with-reference upsert's conflict target omits its partial
// index's `WHERE amex_reference IS NOT NULL`, so SQLite rejects the statement
// ("ON CONFLICT clause does not match any PRIMARY KEY or UNIQUE constraint") —
// identically on the shipped 0011 schema, before and after 0049. No code path
// sets a reference (netanswerLinesToImportInputs never does), so it has never
// fired.
//
// "Rows with a reference: behaviour unchanged" therefore means: the path
// rejects exactly as it did before, and stores nothing. That is pinned here so
// fixing it is a deliberate, visible change. What TASK-045 itself changes on
// this path is covered and passing elsewhere: the reference key tuple
// (amex-import-edges) and occurrence = 1 (the withOccurrences test below).
//
// Intended behaviour once the conflict target carries the index's WHERE clause
// (replace the rejects below with these, same `rows`):
//   assert.deepEqual(await f.writers.importAmexLines(rows, "fixture"), { inserted: 3, updated: 0, unchanged: 0 });
//   const ids = f.all("SELECT id, occurrence FROM amex_statement_lines ORDER BY rowid");
//   assert.deepEqual(ids.map((r) => r.occurrence), [1, 1, 1]);
//   assert.deepEqual(await f.writers.importAmexLines(rows, "fixture"), { inserted: 0, updated: 0, unchanged: 3 });
//   assert.deepEqual(f.all("SELECT id, occurrence FROM amex_statement_lines ORDER BY rowid"), ids);
test("rows with a reference are unchanged by TASK-045: the with-reference import path still rejects loudly (KNOWN pre-existing defect)", async () => {
  const f = amexFixture();
  const referenced = (amexReference: string, cardholderName: string): ImportAmexLineInput => ({
    statementMonth: MONTH,
    transactionDate: "2026/10/02",
    merchant: "SYNTH RAIL",
    amountMinor: 2750,
    rawJson: "{}",
    amexReference,
    cardholderName,
  });
  // Same date, merchant and amount — only the reference tells them apart.
  const rows = [referenced("REF-A", "Ann"), referenced("REF-B", "Ann"), referenced("REF-A", "Bob")];
  await assert.rejects(
    f.writers.importAmexLines(rows, "fixture"),
    /ON CONFLICT clause does not match any PRIMARY KEY or UNIQUE constraint/,
  );
  assert.equal(
    f.get("SELECT COUNT(*) AS n FROM amex_statement_lines").n,
    0,
    "the rejected statement stored nothing — and the audit entry is not written either",
  );
  assert.equal(f.get("SELECT COUNT(*) AS n FROM receipt_audit_log WHERE action = 'amex.imported'").n, 0);
});

test("withOccurrences numbers each identity in row order; referenced rows are always 1", () => {
  const row = (merchant: string, extra: { cardholderName?: string; amexReference?: string } = {}) => ({
    transactionDate: "2026-10-02",
    amountMinor: 2750,
    merchant,
    cardholderName: "Ann",
    ...extra,
  });
  const numbered = withOccurrences([
    row("SYNTH RAIL"),
    row("SYNTH STORE"),
    row("SYNTH RAIL"),
    row("SYNTH RAIL", { cardholderName: "Bob" }), // another cardholder is another identity
    row("SYNTH RAIL"),
    row("SYNTH CAFE", { amexReference: "REF-A" }),
  ]);
  assert.deepEqual(
    numbered.map((r) => [r.cardholderName, r.merchant, r.occurrence]),
    [
      ["Ann", "SYNTH RAIL", 1],
      ["Ann", "SYNTH STORE", 1],
      ["Ann", "SYNTH RAIL", 2],
      ["Bob", "SYNTH RAIL", 1],
      ["Ann", "SYNTH RAIL", 3],
      ["Ann", "SYNTH CAFE", 1],
    ],
  );
  assert.deepEqual(withOccurrences(numbered), numbered, "already-numbered input renumbers to itself");
});

test("migration 0049: an import whose conflict target lacks occurrence is rejected loudly — roll forward, not back", () => {
  const f = amexFixture();
  // The statement a Worker older than 0049 prepares (its target was the old
  // 5-column index). SQLite refuses it at prepare time instead of collapsing
  // identical charges, so such an import fails loudly and stays healable.
  assert.throws(
    () =>
      f.sql
        .prepare(
          `INSERT INTO amex_statement_lines
             (id, statement_month, transaction_date, merchant, amount_minor, raw_json, created_at)
           VALUES ('x', '${MONTH}', '2026-10-02', 'SYNTH RAIL', 2750, '{}', 't')
           ON CONFLICT (statement_month, transaction_date, amount_minor, merchant, cardholder_name)
             WHERE amex_reference IS NULL
           DO UPDATE SET merchant = excluded.merchant`,
        )
        .run(),
    /ON CONFLICT clause does not match any PRIMARY KEY or UNIQUE constraint/,
  );
  assert.equal(f.get("SELECT COUNT(*) AS n FROM amex_statement_lines").n, 0);
});

// ─── B. Stored lines must equal the statement ───────────────────────────────

test("sign-off and the export finalize gate both refuse a line-short month; re-uploading the statement heals it", async () => {
  const f = amexFixture();
  await postImport(f, csv([TICKET, OTHER]));
  // The state the bug left behind: the artifact says 2 transactions, one line
  // is stored — and that line is clean on every per-line rule, so only the
  // statement comparison can see that the month is short.
  f.sql.exec(
    `DELETE FROM amex_statement_lines WHERE merchant = 'SYNTH STORE';
     UPDATE amex_statement_lines
        SET match_status = 'no_receipt', receipt_status = 'no_receipt_required',
            receipt_missing_reason = 'personal, reimbursed', expense_category_code = 'supplies'`,
  );

  // Sign-off: 400, and the FIRST (here only) blocker belongs to no line.
  const signoff = await postSignoff(f);
  assert.equal(signoff.status, 400, await signoff.clone().text());
  const { blockers } = (await signoff.json()) as { blockers: { lineId: string | null; message: string }[] };
  assert.deepEqual(blockers.map((b) => b.lineId), [null], JSON.stringify(blockers));
  assert.match(blockers[0]!.message, /AMEX statement incomplete: 1 statement line\(s\) totalling ¥2750.*2 transaction\(s\) totalling ¥6050/);
  assert.equal(f.get("SELECT COUNT(*) AS n FROM amex_reconciliations").n, 0, "nothing was sealed");

  // The export finalize gate, loading the month's artifact itself.
  const closing = f.load<typeof import("@/lib/receipts/month-closing")>("lib/receipts/month-closing.ts");
  const short = await closing.validateMonthReadyForExportDetailed(MONTH);
  const incomplete = short.filter((b) => b.message.startsWith("AMEX statement incomplete"));
  assert.equal(incomplete.length, 1, JSON.stringify(short));
  assert.equal(incomplete[0]!.code, "amex_line");
  assert.equal(incomplete[0]!.href, `/receipts/reconcile?month=${MONTH}`);

  // The remedy the message names: upload the same statement CSV again.
  const again = await postImport(f, csv([TICKET, OTHER]));
  assert.equal(again.status, 200, await again.clone().text());
  assert.match((await importBody(again)).message ?? "", /completed in place/);
  assert.deepEqual(lines(f).map((l) => [l.merchant, l.occurrence]), [["SYNTH RAIL", 1], ["SYNTH STORE", 1]]);

  // Whole statement stored: neither surface blocks on completeness, and the
  // month signs off once the restored line is resolved too.
  assert.ok(
    !(await closing.validateMonthReadyForExportDetailed(MONTH)).some((b) => b.message.startsWith("AMEX statement incomplete")),
  );
  f.sql.exec(
    `UPDATE amex_statement_lines
        SET match_status = 'no_receipt', receipt_status = 'no_receipt_required',
            receipt_missing_reason = 'personal, reimbursed', expense_category_code = 'supplies'
      WHERE merchant = 'SYNTH STORE'`,
  );
  const signedOff = await postSignoff(f);
  assert.equal(signedOff.status, 200, await signedOff.clone().text());
  assert.equal(((await signedOff.json()) as { finalized: boolean }).finalized, true);
});

test("a statement record with a null total is NOT repaired by re-uploading the same file — which is why that blocker asks for a repair", async () => {
  const f = amexFixture();
  await postImport(f, csv([TICKET, OTHER]));
  // The shape an import left before the parser failed closed on a missing
  // 今回ご請求額 (TASK-038 F4): lines complete, statement total NULL.
  f.sql.exec("UPDATE amex_statement_artifacts SET statement_total_amount_cents = NULL");

  // With the artifact's own lines complete the sha branch answers "already
  // uploaded" and imports nothing; the heal path would not rewrite the field
  // either. So "upload it again" would be an errand — the message must not
  // send the operator on one.
  const again = await postImport(f, csv([TICKET, OTHER]));
  assert.equal(again.status, 200, await again.clone().text());
  assert.equal((await importBody(again)).duplicate, true);
  assert.equal(
    f.get("SELECT statement_total_amount_cents AS total FROM amex_statement_artifacts").total,
    null,
    "the re-upload left the record exactly as it was",
  );

  const { statementCompletenessMessage } = f.load<
    typeof import("@/lib/receipts/reconciliation-signoff")
  >("lib/receipts/reconciliation-signoff.ts");
  const artifact = {
    transaction_count: f.get("SELECT transaction_count AS value FROM amex_statement_artifacts").value as number | null,
    statement_total_amount_cents: f.get("SELECT statement_total_amount_cents AS value FROM amex_statement_artifacts").value as number | null,
  };
  const message = statementCompletenessMessage(
    f.all("SELECT amount_minor FROM amex_statement_lines").map((r) => ({ amount_minor: Number(r.amount_minor) })),
    artifact,
  );
  assert.match(message ?? "", /has no statement total.*needs repairing before the month can be closed/);
  assert.doesNotMatch(message ?? "", /Upload the/, "no re-upload errand for a case it cannot fix");
});

test("a statement whose lines are not fully stored is refused: no parsed badge, previous statement live; the same file then heals", async () => {
  const f = amexFixture();
  await postImport(f, csv([TICKET, OTHER])); // statement 1, parsed
  // Silently drop one incoming row at the storage boundary. importAmexLines
  // still reports success — only reading the lines back can notice.
  f.sql.exec(
    `CREATE TRIGGER drop_cafe BEFORE INSERT ON amex_statement_lines
       WHEN NEW.merchant = 'SYNTH CAFE' BEGIN SELECT RAISE(IGNORE); END;`,
  );

  // Fresh path: statement 2 (RAIL + CAFE) replaces statement 1 (RAIL + STORE).
  const short = await postImport(f, csv([TICKET, THIRD]));
  assert.equal(short.status, 500);
  const shortBody = await importBody(short);
  assert.equal(shortBody.ok, false);
  assert.match(shortBody.error ?? "", /AMEX statement incomplete: 1 statement line\(s\) totalling ¥2750.*2 transaction\(s\) totalling ¥3630/);
  assert.deepEqual(artifactStatuses(f), ["parsed", "uploaded"], "the fresh artifact did not earn parsed");
  assert.deepEqual(
    lines(f).map((l) => l.merchant),
    ["SYNTH RAIL", "SYNTH STORE"],
    "the previous statement was not retired",
  );

  // Heal path: the same file again while rows still drop — refused the same
  // way; no third artifact, nothing badged or retired.
  const shortHeal = await postImport(f, csv([TICKET, THIRD]));
  assert.equal(shortHeal.status, 500);
  assert.match((await importBody(shortHeal)).error ?? "", /AMEX statement incomplete/);
  assert.deepEqual(artifactStatuses(f), ["parsed", "uploaded"]);
  assert.deepEqual(
    lines(f).map((l) => l.merchant),
    ["SYNTH RAIL", "SYNTH STORE"],
  );

  // Storage whole again: the same file completes the import ('uploaded' +
  // lines → heal), retires statement 1 and only then earns parsed.
  f.sql.exec("DROP TRIGGER drop_cafe");
  const healed = await postImport(f, csv([TICKET, THIRD]));
  assert.equal(healed.status, 200, await healed.clone().text());
  assert.match((await importBody(healed)).message ?? "", /completed in place/);
  assert.deepEqual(lines(f).map((l) => l.merchant), ["SYNTH CAFE", "SYNTH RAIL"]);
  assert.equal(storedTotal(f), 2750 + 880);
  assert.deepEqual(artifactStatuses(f), ["replaced", "parsed"]);
});
