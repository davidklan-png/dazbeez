// The one-off December 2026 repair script, run against the real schema.
// Merchant and amounts are invented; only the record ids match the script.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { statementCompletenessMessage } from "@/lib/receipts/reconciliation-signoff";
import { amexFixture } from "./helpers/amex-sqlite";

const REPAIR = readFileSync("db/receipts/scripts/2026-12-restore-identical-amex-charge.sql", "utf8");
const SIBLING = "d49614f7-88bb-4d2e-9b97-7f53ccd1dd7e";
const ARTIFACT = "6d487f25-5770-4c47-84fd-03f8374f662e";
const SHA = "b742f0672ebb85d094d096f006b437cf0bf83e4a8af56dd83fd27be840343815";

/** The incident shape: the statement has 3 charges, 2 are stored. */
function incident(extra = "") {
  const f = amexFixture();
  f.sql.exec(`
    INSERT INTO amex_statement_artifacts (id, statement_month, r2_key, sha256_hash, file_size_bytes,
      uploaded_by, uploaded_at, import_status, transaction_count, statement_total_amount_cents, created_at, updated_at)
    VALUES ('${ARTIFACT}', '2026-12', 'k', '${SHA}', 1, 'fixture', 't', 'parsed', 3, 6300, 't', 't');
    INSERT INTO amex_statement_lines (id, statement_month, transaction_date, merchant, amount_minor, raw_json,
      created_at, statement_artifact_id, cardholder_name, raw_csv_line_number, source_file_sha256, expense_category_code)
    VALUES
      ('${SIBLING}', '2026-12', '2026-10-22', 'SYNTH RAIL', 2750, '{"fields":["x"],"lineNumber":12}',
        't', '${ARTIFACT}', 'Ann', 12, '${SHA}', 'supplies'),
      ('other', '2026-12', '2026-10-23', 'SYNTH CAFE', 800, '{}', 't', '${ARTIFACT}', 'Ann', 13, '${SHA}', NULL);
    ${extra}`);
  return f;
}
const rows = (f: ReturnType<typeof incident>) => f.all("SELECT * FROM amex_statement_lines ORDER BY id");
const audits = (f: ReturnType<typeof incident>) =>
  Number(f.get("SELECT COUNT(*) AS n FROM receipt_audit_log WHERE actor = '2026-12-restore-identical-amex-charge.sql'").n);

test("repair adds only the missing charge, completes the statement, and is a no-op the second time", () => {
  const f = incident();
  const before = rows(f);
  f.sql.exec(REPAIR);

  const added = rows(f).filter((r) => !before.some((b) => b.id === r.id));
  assert.equal(added.length, 1);
  const line = added[0]!;
  assert.deepEqual(
    [line.merchant, line.amount_minor, line.transaction_date, line.cardholder_name, line.occurrence,
      line.raw_csv_line_number, line.match_status, line.receipt_status, line.matched_receipt_id, line.statement_artifact_id],
    ["SYNTH RAIL", 2750, "2026-10-22", "Ann", 2, 11, "unmatched", "missing_receipt", null, ARTIFACT],
  );
  assert.deepEqual(JSON.parse(String(line.raw_json)), { fields: ["x"], lineNumber: 11 });
  assert.deepEqual(rows(f).filter((r) => r.id !== line.id), before, "existing lines are untouched");
  assert.equal(f.revision(String(line.id)), 0, "the new line is editable");
  assert.equal(
    statementCompletenessMessage(rows(f).map((r) => ({ amount_minor: Number(r.amount_minor) })), {
      transaction_count: 3, statement_total_amount_cents: 6300,
    }),
    null,
  );

  const after = rows(f);
  f.sql.exec(REPAIR);
  assert.deepEqual(rows(f), after);
  assert.equal(audits(f), 1);
});

for (const [label, sql] of [
  ["the month is signed off", `INSERT INTO amex_reconciliations(id,statement_month,status,line_count,matched_count,no_receipt_count,created_by,created_at)
      VALUES ('seal','2026-12','finalized',2,0,0,'fixture','t');`],
  ["the statement total differs", "UPDATE amex_statement_artifacts SET statement_total_amount_cents = 6301;"],
  ["the month is short by another number of lines", "UPDATE amex_statement_artifacts SET transaction_count = 4;"],
  ["the statement was replaced", "UPDATE amex_statement_artifacts SET import_status = 'replaced';"],
  ["the sibling is not CSV line 12", `UPDATE amex_statement_lines SET raw_csv_line_number = 9 WHERE id = '${SIBLING}';`],
] as const) {
  test(`repair writes nothing when ${label}`, () => {
    const f = incident(sql);
    const before = rows(f);
    f.sql.exec(REPAIR);
    assert.deepEqual(rows(f), before);
    assert.equal(audits(f), 0);
  });
}
