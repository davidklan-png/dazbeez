import test from "node:test";
import assert from "node:assert/strict";
import {
  validateMonthReadyForExportCore,
  validateMonthReadyForExportCoreDetailed,
  type ExportBundle,
  type ValidateMonthReadyInput,
} from "@/lib/receipts/month-closing";
import { computeExportBlockers } from "@/lib/receipts/blockers";
import type {
  AmexReconciliation,
  AmexStatementLine,
  ExportRow,
  ReceiptRecord,
} from "@/lib/receipts/types";

const MONTH = "2026-06";

function makeReceipt(overrides: Partial<ReceiptRecord> = {}): ReceiptRecord {
  return {
    revision: 0,
    id: "r-1",
    captured_at: "2026-06-15T10:00:00Z",
    captured_by: "test",
    source: "mobile_capture",
    original_filename: "r.jpg",
    payment_path: "CASH",
    expense_type: "misc",
    transaction_date: "2026-06-15",
    merchant: "Test Merchant",
    amount_minor: 1000,
    currency: "JPY",
    tax_amount_minor: null,
    business_purpose: null,
    alcohol_present: 0,
    attendees_required: 0,
    status: "reviewed",
    original_r2_key: "receipts/2026/06/r-1/f.jpg",
    original_sha256: "abc",
    original_content_type: "image/jpeg",
    original_size_bytes: 1024,
    processed_r2_key: null,
    extraction_json: null,
    legacy: 0,
    exported_month: null,
    expense_category_code: "supplies",
    deleted_at: null,
    deleted_by: null,
    delete_reason: null,
    created_at: "2026-06-15T10:00:00Z",
    updated_at: "2026-06-15T10:00:00Z",
    ...overrides,
  };
}

function makeLine(overrides: Partial<AmexStatementLine> = {}): AmexStatementLine {
  return {
    revision: 0,
    id: "line-1",
    statement_month: MONTH,
    transaction_date: "2026-06-15",
    posting_date: null,
    merchant: "TEST MERCHANT",
    amount_minor: 1000,
    currency: "JPY",
    amex_reference: "REF001",
    matched_receipt_id: null,
    match_status: "confirmed",
    raw_json: "{}",
    created_at: "2026-06-15T00:00:00Z",
    occurrence: 1,
    statement_artifact_id: null,
    cardholder_name: null,
    cardholder_flag: null,
    payment_type: null,
    prepayment_flag: null,
    memo: null,
    raw_csv_line_number: null,
    source_file_sha256: null,
    imported_at: null,
    expense_category: "unknown",
    category_status: "uncategorized",
    receipt_status: "matched",
    receipt_missing_reason: null,
    business_trip_id: null,
    business_trip_status: "not_applicable",
    expense_category_code: "supplies",
    re_review_needed: 0,
    updated_at: null,
    ...overrides,
  };
}

function makeReconciliation(overrides: Partial<AmexReconciliation> = {}): AmexReconciliation {
  return {
    id: "recon-1",
    statement_month: MONTH,
    statement_artifact_id: null,
    status: "finalized",
    manifest_r2_key: "manifests/2026-06.csv",
    manifest_sha256: "sha",
    line_count: 1,
    matched_count: 1,
    no_receipt_count: 0,
    created_by: "test",
    created_at: "2026-06-15T00:00:00Z",
    finalized_by: "test",
    finalized_at: "2026-06-15T00:00:00Z",
    ...overrides,
  };
}

function makeBundle(overrides: Partial<ExportBundle> = {}): ExportBundle {
  return {
    rows: [],
    receipts: [],
    amexLines: [],
    attendeeMap: new Map(),
    attendeeDirectory: [],
    amexAttendees: {},
    items: [],
    ...overrides,
  };
}

/** Clean input: every gate silent → core returns []. */
function makeInput(overrides: Partial<ValidateMonthReadyInput> = {}): ValidateMonthReadyInput {
  const bundle = overrides.bundle ?? makeBundle();
  return {
    month: MONTH,
    reconciliation: makeReconciliation(),
    bundle,
    // The statement the fixture lines came from (migration 0049): matching
    // them by default, so gate 4's completeness check stays silent unless a
    // test supplies its own artifact.
    statementArtifact:
      bundle.amexLines.length === 0
        ? null
        : {
            transaction_count: bundle.amexLines.length,
            statement_total_amount_cents: bundle.amexLines.reduce((sum, l) => sum + l.amount_minor, 0),
          },
    unknownReceipts: [],
    unreviewedReceipts: [],
    amexAttendees: {},
    complianceSummary: { blockers: 0, warnings: 0 },
    complianceSettings: { export_block_on_warnings: false },
    crossMonthMatchedLines: [],
    receiptFileCounts: new Map(),
    ...overrides,
  };
}

test("gate core: clean input returns no blockers", () => {
  assert.deepEqual(validateMonthReadyForExportCore(makeInput()), []);
});

// (1.6) message_not_reviewed — the server-side fix for the 2026-06 loss. A draft
// whose operator_message decision timestamp is NULL (the operator never saved a
// preface nor clicked "no message") must block finalize, so an empty
// 【今月のご連絡】 can't ship indistinguishable from a deliberate "no message."
// operator_message_updated_at is written ONLY by an explicit decision now
// (recordExportBundle no longer touches it), so NULL reliably means undecided.
test("gate 1.6 (message_not_reviewed): a draft with no message decision blocks finalize", () => {
  const blockers = validateMonthReadyForExportCoreDetailed(
    makeInput({
      exportBuild: { bundleBuiltAt: "2026-08-11T00:00:00Z", operatorMessageUpdatedAt: null },
    }),
  );
  assert.ok(
    blockers.some((b) => b.code === "message_not_reviewed"),
    `expected message_not_reviewed; got ${JSON.stringify(blockers)}`,
  );
});

test("gate 1.6: a decided message (timestamp set) does NOT block on message_not_reviewed", () => {
  const blockers = validateMonthReadyForExportCoreDetailed(
    makeInput({
      exportBuild: { bundleBuiltAt: "2026-08-11T00:00:00Z", operatorMessageUpdatedAt: "2026-08-11T01:00:00Z" },
    }),
  );
  assert.ok(
    !blockers.some((b) => b.code === "message_not_reviewed"),
    `a decided message must not block; got ${JSON.stringify(blockers)}`,
  );
});

test("gate 1.6: no draft (exportBuild null) → no message_not_reviewed (nothing to decide)", () => {
  const blockers = validateMonthReadyForExportCoreDetailed(makeInput());
  assert.ok(
    !blockers.some((b) => b.code === "message_not_reviewed"),
    "no open draft ⇒ no message decision required",
  );
});

// (1.5) message_stale — Backlog #24 concrete case. The remedy (Rebuild draft)
// lives on the export page but the blocker surfaces on /review; with no link the
// operator had to hunt for it (2026-06). The blocker must now carry an href so
// it reads as a route, not dead prose.
test("gate 1.5 (message_stale): the blocker carries an href to the export page (Rebuild draft)", () => {
  const blockers = validateMonthReadyForExportCoreDetailed(
    makeInput({
      exportBuild: { bundleBuiltAt: "2026-08-11T00:00:00Z", operatorMessageUpdatedAt: "2026-08-11T01:00:00Z" },
    }),
  );
  const stale = blockers.find((b) => b.code === "message_stale");
  assert.ok(stale, `expected message_stale; got ${JSON.stringify(blockers)}`);
  assert.equal(
    stale?.href,
    `/receipts/export?month=${MONTH}`,
    "message_stale must link to the export page where Rebuild draft lives",
  );
});

// (1) Statement-sealed
test("gate 1: missing reconciliation blocks", () => {
  const blockers = validateMonthReadyForExportCore(makeInput({ reconciliation: null }));
  assert.equal(
    blockers.some((b) => b.startsWith("No finalized reconciliation for 2026-06")),
    true,
  );
});

// (2) UNKNOWN payment_path
test("gate 2: UNKNOWN payment_path receipts block", () => {
  const blockers = validateMonthReadyForExportCore(
    makeInput({ unknownReceipts: [{ id: "r-unk", merchant: "DAISO" }] }),
  );
  assert.ok(
    blockers.some((b) => b.includes("DAISO") && b.includes("payment_path is UNKNOWN")),
    JSON.stringify(blockers),
  );
});

// (2.5) Unreviewed, incl. isPendingProcessing exclusion
test("gate 2.5: needs_review receipt (not pending) blocks; pending is excluded", () => {
  const blocking = validateMonthReadyForExportCore(
    makeInput({
      unreviewedReceipts: [makeReceipt({ id: "r-needs", status: "needs_review", merchant: "LAWSON" })],
    }),
  );
  assert.ok(
    blocking.some((b) => b.includes("LAWSON") && b.includes("unreviewed")),
    JSON.stringify(blocking),
  );

  // A needs_review receipt still in the extraction queue is "pending
  // processing", not "unreviewed" — must NOT block here.
  const pending = validateMonthReadyForExportCore(
    makeInput({
      unreviewedReceipts: [
        makeReceipt({ id: "r-pend", status: "needs_review", extraction_state: "queued" }),
      ],
    }),
  );
  assert.ok(
    !pending.some((b) => b.includes("unreviewed")),
    `pending needs_review must not produce an unreviewed blocker: ${JSON.stringify(pending)}`,
  );
});

// ADR 0006 (PR #2): gate 2.5 now derives its in-scope set from the bundle,
// which includes matched AMEX receipts. An unreviewed AMEX receipt that ships
// in M must block M's finalize — it is no longer hidden by calendar-date
// scoping (the PR #73 behavior this supersedes). The core does not special-case
// payment_path at gate 2.5; AMEX is skipped only at gate 3 (field checks).
test("gate 2.5: unreviewed AMEX receipt (in scope via bundle) blocks", () => {
  const blockers = validateMonthReadyForExportCore(
    makeInput({
      unreviewedReceipts: [
        makeReceipt({
          id: "r-amex-needs",
          payment_path: "AMEX",
          status: "needs_review",
          merchant: "AMEX MATCH",
        }),
      ],
    }),
  );
  assert.ok(
    blockers.some((b) => b.includes("AMEX MATCH") && b.includes("unreviewed")),
    `unreviewed AMEX in scope must block: ${JSON.stringify(blockers)}`,
  );
});

// (3) Receipt-level (CASH/DIGITAL) field completeness
test("gate 3: CASH receipt missing expense category blocks; AMEX is skipped here", () => {
  const blockers = validateMonthReadyForExportCore(
    makeInput({
      bundle: makeBundle({
        receipts: [makeReceipt({ id: "r-cash", payment_path: "CASH", expense_category_code: null })],
      }),
    }),
  );
  assert.ok(
    blockers.some((b) => b.includes("r-cash") && b.includes("missing expense category")),
    JSON.stringify(blockers),
  );

  // AMEX receipts are validated via the line checks (gate 4), not here.
  const amex = validateMonthReadyForExportCore(
    makeInput({
      bundle: makeBundle({
        receipts: [makeReceipt({ id: "r-amex", payment_path: "AMEX", expense_category_code: null })],
      }),
    }),
  );
  assert.ok(
    !amex.some((b) => b.includes("r-amex") && b.includes("missing expense category")),
    `AMEX receipt must not hit gate 3: ${JSON.stringify(amex)}`,
  );
});

// (3b) Attendee-directory resolution (migration 0022): a receipt whose
// category requires attendees must have every attendee name resolve to a
// directory entry (company/title). Unresolved → blocker.
const ATTENDEE_DIR = [
  { id: 1, company: "Acme", title: "Director", name: "Alice" },
];

test("gate 3b: CASH receipt with an unresolved attendee name blocks", () => {
  const receipt = makeReceipt({
    id: "r-cash",
    payment_path: "CASH",
    expense_category_code: "meeting",
  });
  const bundle = makeBundle({
    receipts: [receipt],
    attendeeMap: new Map([["r-cash", ["Alice", "Ghost"]]]),
    attendeeDirectory: ATTENDEE_DIR,
  });
  const blockers = validateMonthReadyForExportCore(
    makeInput({ bundle, receiptFileCounts: new Map([["r-cash", 1]]) }),
  );
  assert.ok(
    blockers.some(
      (b) => b.includes("Ghost") && b.includes("not registered in the attendee directory"),
    ),
    JSON.stringify(blockers),
  );
});

test("gate 3b: CASH receipt with all attendees resolved passes (no directory blocker)", () => {
  const receipt = makeReceipt({
    id: "r-cash",
    payment_path: "CASH",
    expense_category_code: "meeting",
  });
  const bundle = makeBundle({
    receipts: [receipt],
    attendeeMap: new Map([["r-cash", ["Alice"]]]),
    attendeeDirectory: ATTENDEE_DIR,
  });
  const blockers = validateMonthReadyForExportCore(
    makeInput({ bundle, receiptFileCounts: new Map([["r-cash", 1]]) }),
  );
  assert.ok(
    !blockers.some((b) => b.includes("not registered in the attendee directory")),
    `resolved attendees must not block: ${JSON.stringify(blockers)}`,
  );
});

// (3.5) Foreign-currency receipt rows (audit finding 5, 2026-11-09). The 集計,
// recon CSVs and delivery email are yen-denominated; a non-JPY receipt row's
// amount_minor is foreign minor units and would sum as false yen. The gate
// inspects bundle.rows (what ships), NOT bundle.receipts — a foreign receipt
// matched to a JPY AMEX line ships on the line row and must NOT block.
function makeRow(overrides: Partial<ExportRow> = {}): ExportRow {
  return {
    rowType: "receipt",
    lineId: null,
    rawCsvLineNumber: null,
    matchStatus: null,
    receiptStatus: null,
    missingReceiptReason: null,
    cardholderName: null,
    businessTripStatus: null,
    receiptId: "r-1",
    status: "reviewed",
    originalR2Key: "receipts/2026/06/r-1/f.jpg",
    transactionDate: "2026-06-15",
    merchant: "Test Merchant",
    amountMinor: 10000,
    currency: "JPY",
    expenseType: "misc",
    expenseCategoryCode: "supplies",
    expenseCategoryJa: "消耗品費",
    expenseCategoryEn: "Supplies",
    paymentPath: "CASH",
    businessPurpose: null,
    attendees: [],
    invoiceRegistrationNumber: null,
    qualifiedInvoiceStatus: null,
    taxRate: null,
    taxAmountMinor: null,
    sourceType: null,
    counterpartyName: null,
    ...overrides,
  };
}

test("gate 3.5: a USD CASH receipt row blocks with receipt_foreign_currency and a review href", () => {
  const blockers = validateMonthReadyForExportCoreDetailed(
    makeInput({
      bundle: makeBundle({
        rows: [makeRow({ receiptId: "r-usd", merchant: "Anthropic", currency: "USD", amountMinor: 10000 })],
      }),
    }),
  );
  const fx = blockers.find((b) => b.code === "receipt_foreign_currency");
  assert.ok(fx, `expected receipt_foreign_currency; got ${JSON.stringify(blockers)}`);
  assert.equal(fx!.href, `/receipts/review/r-usd?month=${MONTH}`);
  assert.match(fx!.message, /USD/);
});

test("gate 3.5: a JPY+USD month blocks ONLY the USD row", () => {
  const blockers = validateMonthReadyForExportCoreDetailed(
    makeInput({
      bundle: makeBundle({
        rows: [
          makeRow({ receiptId: "r-jpy", merchant: "LAWSON", currency: "JPY", amountMinor: 1200 }),
          makeRow({ receiptId: "r-usd", merchant: "Anthropic", currency: "USD", amountMinor: 10000 }),
        ],
      }),
    }),
  );
  const fx = blockers.filter((b) => b.code === "receipt_foreign_currency");
  assert.equal(fx.length, 1, `exactly one currency blocker: ${JSON.stringify(fx)}`);
  assert.match(fx[0]!.message, /Anthropic/);
});

test("gate 3.5: a DIGITAL EUR row blocks (payment-path independence)", () => {
  const blockers = validateMonthReadyForExportCoreDetailed(
    makeInput({
      bundle: makeBundle({
        rows: [makeRow({ receiptId: "r-eur", merchant: "Cloudflare", currency: "EUR", paymentPath: "DIGITAL" })],
      }),
    }),
  );
  assert.ok(
    blockers.some((b) => b.code === "receipt_foreign_currency" && b.message.includes("EUR")),
    `DIGITAL EUR must block: ${JSON.stringify(blockers)}`,
  );
});

test("gate 3.5: a USD receipt on a JPY AMEX line row does NOT block (0026 memo path stays valid)", () => {
  // The USD receipt's cents never enter totals: the shipped row is the LINE's
  // (rowType amex_line, JPY). The foreign receipt is ATTACHED (present in
  // bundle.receipts, exactly as buildExportBundle attaches matched evidence)
  // but ships on the line row only — no currency blocker may fire. Attaching
  // the USD record is what catches a regression that gates bundle.receipts
  // (all attached receipts) instead of bundle.rows (what actually exports).
  const usdReceipt = makeReceipt({
    id: "r-usd-matched",
    payment_path: "AMEX",
    merchant: "CLOUDFLARE",
    currency: "USD",
    amount_minor: 10000, // $100.00 in cents — NOT the line's ¥1500
  });
  const blockers = validateMonthReadyForExportCoreDetailed(
    makeInput({
      bundle: makeBundle({
        receipts: [usdReceipt],
        rows: [
          makeRow({
            rowType: "amex_line",
            lineId: "line-1",
            receiptId: "r-usd-matched",
            merchant: "CLOUDFLARE",
            currency: "JPY",
            amountMinor: 1500,
            paymentPath: "AMEX",
          }),
        ],
      }),
      receiptFileCounts: new Map([["r-usd-matched", 1]]),
    }),
  );
  assert.ok(
    !blockers.some((b) => b.code === "receipt_foreign_currency"),
    `an attached USD receipt shipping on a JPY amex_line row must not fire the currency gate: ${JSON.stringify(blockers)}`,
  );
});

test("gate 3.5: lowercase stored 'usd' blocks (currency case is normalized)", () => {
  const blockers = validateMonthReadyForExportCoreDetailed(
    makeInput({
      bundle: makeBundle({
        rows: [makeRow({ receiptId: "r-lower", merchant: "OpenAI", currency: "usd" })],
      }),
    }),
  );
  assert.ok(
    blockers.some((b) => b.code === "receipt_foreign_currency" && b.message.includes("USD")),
    `lowercase 'usd' must block as USD: ${JSON.stringify(blockers)}`,
  );
});

// (4) AMEX-line checks (validateAmexLinesForSignoff)
test("gate 4: unresolved AMEX line blocks via validateAmexLinesForSignoff", () => {
  const blockers = validateMonthReadyForExportCore(
    makeInput({
      bundle: makeBundle({
        amexLines: [makeLine({ match_status: "unmatched", merchant: "UNMATCHED CO" })],
      }),
    }),
  );
  assert.ok(
    blockers.some((b) => b.includes("UNMATCHED CO") && b.includes("unresolved match status")),
    JSON.stringify(blockers),
  );
  // NOTE: the consolidated-receipt sum rule (≥2 confirmed lines sharing a
  // receipt must sum to the receipt total) lives in validateAmexLinesForSignoff
  // and is covered by tests/receipts/reconciliation-signoff.test.ts.
});

// (4) Statement completeness (migration 0049). A month that stored fewer lines
// than its statement cannot be finalized however clean the stored lines are —
// a missing line has no row for a per-line rule to fire on.
test("gate 4: a line-short month blocks finalize, as an amex_line blocker linking the month's Reconcile", () => {
  const line = makeLine({
    matched_receipt_id: null,
    match_status: "no_receipt",
    receipt_status: "no_receipt_required",
    receipt_missing_reason: "lost",
  });
  const blockers = validateMonthReadyForExportCoreDetailed(
    makeInput({
      bundle: makeBundle({ amexLines: [line] }),
      statementArtifact: { transaction_count: 2, statement_total_amount_cents: 1000 + 500 },
    }),
  );
  // The stored line itself is clean: the ONLY blocker is the missing one.
  assert.equal(blockers.length, 1, JSON.stringify(blockers));
  assert.equal(blockers[0].code, "amex_line");
  assert.match(blockers[0].message, /1 statement line\(s\).*2 transaction\(s\)/);
  assert.equal(blockers[0].href, `/receipts/reconcile?month=${MONTH}`);
});

test("gate 4: stored lines with no statement, or a statement with a null total, block", () => {
  const bundle = makeBundle({ amexLines: [makeLine()] });
  for (const statementArtifact of [
    null,
    { transaction_count: 1, statement_total_amount_cents: null },
  ]) {
    const blockers = validateMonthReadyForExportCore(makeInput({ bundle, statementArtifact }));
    assert.equal(
      blockers.filter((b) => b.startsWith("AMEX statement incomplete")).length,
      1,
      `statementArtifact=${JSON.stringify(statementArtifact)}: ${JSON.stringify(blockers)}`,
    );
  }
});

// (5) Compliance
test("gate 5: compliance blockers and (optional) warnings block", () => {
  const withBlockers = validateMonthReadyForExportCore(
    makeInput({ complianceSummary: { blockers: 2, warnings: 0 } }),
  );
  assert.ok(withBlockers.some((b) => b.includes("2 open compliance blocker(s)")));

  const withWarnings = validateMonthReadyForExportCore(
    makeInput({
      complianceSummary: { blockers: 0, warnings: 1 },
      complianceSettings: { export_block_on_warnings: true },
    }),
  );
  assert.ok(withWarnings.some((b) => b.includes("1 open compliance warning(s)")));

  // Warnings don't block when export_block_on_warnings is false.
  const warningsOff = validateMonthReadyForExportCore(
    makeInput({
      complianceSummary: { blockers: 0, warnings: 1 },
      complianceSettings: { export_block_on_warnings: false },
    }),
  );
  assert.ok(!warningsOff.some((b) => b.includes("compliance warning")));
});

// (6) Cross-month match integrity
test("gate 6: receipt matched across months blocks only when this month is implicated", () => {
  const blocking = validateMonthReadyForExportCore(
    makeInput({
      crossMonthMatchedLines: [
        { statement_month: "2026-06", matched_receipt_id: "r-x" },
        { statement_month: "2026-07", matched_receipt_id: "r-x" },
      ],
    }),
  );
  assert.ok(
    blocking.some((b) => b.includes("r-x") && b.includes("multiple statement months")),
    JSON.stringify(blocking),
  );

  // Two months but neither is the one being finalized → no blocker.
  const otherMonths = validateMonthReadyForExportCore(
    makeInput({
      month: "2026-06",
      crossMonthMatchedLines: [
        { statement_month: "2026-07", matched_receipt_id: "r-y" },
        { statement_month: "2026-08", matched_receipt_id: "r-y" },
      ],
    }),
  );
  assert.ok(!otherMonths.some((b) => b.includes("r-y")));

  // Only one month → not ambiguous → no blocker.
  const single = validateMonthReadyForExportCore(
    makeInput({
      crossMonthMatchedLines: [{ statement_month: "2026-06", matched_receipt_id: "r-z" }],
    }),
  );
  assert.ok(!single.some((b) => b.includes("r-z")));
});

// ─── Gate 7: proofs (receipt with zero receipt_files rows) ──────────────────

test("gate 7: a shipped receipt with zero receipt_files rows blocks", () => {
  const receipt = makeReceipt({ id: "r-no-files", merchant: "NoFile Merchant" });
  const bundle = makeBundle({ receipts: [receipt], rows: [] });
  const blockers = validateMonthReadyForExportCore(
    makeInput({ bundle, receiptFileCounts: new Map() }), // r-no-files absent → 0
  );
  assert.ok(
    blockers.some((b) => /no proof file on record/.test(b)),
    "a receipt with zero file rows must block finalize",
  );
});

test("gate 7: a receipt WITH a file row does not block", () => {
  const receipt = makeReceipt({ id: "r-has-files", merchant: "HasFile" });
  const bundle = makeBundle({ receipts: [receipt], rows: [] });
  const blockers = validateMonthReadyForExportCore(
    makeInput({
      bundle,
      receiptFileCounts: new Map([["r-has-files", 1]]),
    }),
  );
  assert.ok(
    !blockers.some((b) => /no proof file on record/.test(b)),
    "a receipt with a file row must not block on proofs",
  );
});

// ─── Tile ⇄ gate parity ───────────────────────────────────────────────────
// The tile (computeExportBlockers) and the gate (validateMonthReadyForExportCore)
// must agree on the shared rules: a receipt/line the tile counts as a blocker
// must also produce a gate blocker, and vice versa. These guard against the
// PR #69→#72 / #73 drift class.

test("parity: uncategorized line — tile count == gate verdict", () => {
  const line = makeLine({
    matched_receipt_id: null,
    match_status: "no_receipt",
    receipt_status: "no_receipt_required",
    receipt_missing_reason: "lost",
    expense_category_code: null,
  });
  const tile = computeExportBlockers([], [line], []);
  const tileCount = tile.find((b) => b.label === "Uncategorized AMEX lines")?.count ?? 0;
  const gate = validateMonthReadyForExportCore(
    makeInput({ bundle: makeBundle({ amexLines: [line] }) }),
  );
  const gateCount = gate.filter((b) => b.includes("missing expense category")).length;
  assert.equal(tileCount, gateCount, `tile=${tileCount} gate=${gateCount}`);
  assert.equal(tileCount, 1);
});

test("parity: unreviewed receipt — tile count == gate verdict", () => {
  const receipt = makeReceipt({ id: "r-needs", status: "needs_review", merchant: "LAWSON" });
  const tile = computeExportBlockers([receipt], [], []);
  const tileCount = tile.find((b) => b.label === "Unreviewed receipts")?.count ?? 0;
  const gate = validateMonthReadyForExportCore(
    makeInput({ unreviewedReceipts: [receipt] }),
  );
  const gateCount = gate.filter((b) => b.includes("unreviewed")).length;
  assert.equal(tileCount, gateCount, `tile=${tileCount} gate=${gateCount}`);
  assert.equal(tileCount, 1);
});

test("parity: unknown payment path — tile count == gate verdict", () => {
  const receipt = makeReceipt({ id: "r-unk", payment_path: "UNKNOWN", merchant: "DAISO" });
  const tile = computeExportBlockers([receipt], [], []);
  const tileCount = tile.find((b) => b.label === "Receipts with unknown payment path")?.count ?? 0;
  const gate = validateMonthReadyForExportCore(
    makeInput({ unknownReceipts: [{ id: "r-unk", merchant: "DAISO" }] }),
  );
  const gateCount = gate.filter((b) => b.includes("payment_path is UNKNOWN")).length;
  assert.equal(tileCount, gateCount, `tile=${tileCount} gate=${gateCount}`);
  assert.equal(tileCount, 1);
});

test("parity: clean fixture — neither tile nor gate flags the shared rules", () => {
  const tile = computeExportBlockers([], [], []);
  const sharedLabels = [
    "Uncategorized AMEX lines",
    "Unreviewed receipts",
    "Receipts with unknown payment path",
  ];
  for (const label of sharedLabels) {
    assert.equal(tile.find((b) => b.label === label)?.count ?? 0, 0, `${label} should be 0`);
  }
  const gate = validateMonthReadyForExportCore(makeInput());
  assert.ok(!gate.some((b) => b.includes("missing expense category")));
  assert.ok(!gate.some((b) => b.includes("unreviewed")));
  assert.ok(!gate.some((b) => b.includes("payment_path is UNKNOWN")));
});

// ─── Blocker hrefs (TASK-038) ─────────────────────────────────────────────
// Every blocker with a concrete remedy must link to it: receipt-level codes
// deep-link the receipt's review page (same shape withWorkMonth produces),
// amex_line links Reconcile, message_not_reviewed links the review page's
// preface anchor. Messages are unchanged — href is additive.

test("href: gate 2/2.5 blockers deep-link the receipt's review page", () => {
  const blockers = validateMonthReadyForExportCoreDetailed(
    makeInput({
      unknownReceipts: [{ id: "r-unk", merchant: "DAISO" }],
      unreviewedReceipts: [makeReceipt({ id: "r-needs", status: "needs_review", merchant: "LAWSON" })],
    }),
  );
  assert.equal(
    blockers.find((b) => b.code === "payment_path_unknown")?.href,
    `/receipts/review/r-unk?month=${MONTH}`,
  );
  assert.equal(
    blockers.find((b) => b.code === "receipt_unreviewed")?.href,
    `/receipts/review/r-needs?month=${MONTH}`,
  );
});

test("href: gate 3 field/attendee blockers deep-link the receipt's review page", () => {
  // Two receipts: a null category fires receipt_field_missing, a meeting
  // receipt with an unregistered attendee fires attendee_unresolved (a null
  // category would skip the attendee check, so one receipt can't hit both).
  const missingCategory = makeReceipt({
    id: "r-field",
    payment_path: "CASH",
    expense_category_code: null,
  });
  const meeting = makeReceipt({
    id: "r-cash",
    payment_path: "CASH",
    expense_category_code: "meeting",
  });
  const bundle = makeBundle({
    receipts: [missingCategory, meeting],
    attendeeMap: new Map([["r-cash", ["Ghost"]]]),
    attendeeDirectory: ATTENDEE_DIR,
  });
  const blockers = validateMonthReadyForExportCoreDetailed(
    makeInput({
      bundle,
      receiptFileCounts: new Map([
        ["r-field", 1],
        ["r-cash", 1],
      ]),
    }),
  );
  assert.equal(
    blockers.find((b) => b.code === "receipt_field_missing")?.href,
    `/receipts/review/r-field?month=${MONTH}`,
  );
  assert.equal(
    blockers.find((b) => b.code === "attendee_unresolved")?.href,
    `/receipts/review/r-cash?month=${MONTH}`,
  );
});

test("href: attendees_required deep-links the receipt's review page", () => {
  const receipt = makeReceipt({
    id: "r-att",
    payment_path: "CASH",
    expense_category_code: "meeting",
  });
  const blockers = validateMonthReadyForExportCoreDetailed(
    makeInput({
      bundle: makeBundle({ receipts: [receipt] }),
      receiptFileCounts: new Map([["r-att", 1]]),
    }),
  );
  assert.equal(
    blockers.find((b) => b.code === "attendees_required")?.href,
    `/receipts/review/r-att?month=${MONTH}`,
  );
});

test("href: gate 4 amex_line blockers deep-link their line in Reconcile", () => {
  const blockers = validateMonthReadyForExportCoreDetailed(
    makeInput({
      bundle: makeBundle({
        amexLines: [
          makeLine({ id: "line-9", match_status: "unmatched", merchant: "UNMATCHED CO" }),
        ],
      }),
    }),
  );
  assert.equal(
    blockers.find((b) => b.code === "amex_line")?.href,
    `/receipts/reconcile?month=${MONTH}&line=line-9`,
  );
});

test("href: gate 4 consolidated-sum blocker (no single line) links the month's Reconcile", () => {
  // Two confirmed lines sharing one receipt whose total ≠ the line sum → the
  // blocker belongs to no single line, so no &line= param.
  const lineA = makeLine({ id: "line-a", matched_receipt_id: "r-hub", amount_minor: 2864 });
  const lineB = makeLine({ id: "line-b", matched_receipt_id: "r-hub", amount_minor: 4185 });
  const receipt = makeReceipt({ id: "r-hub", amount_minor: 9999 });
  const blockers = validateMonthReadyForExportCoreDetailed(
    makeInput({
      bundle: makeBundle({ amexLines: [lineA, lineB], receipts: [receipt] }),
    }),
  );
  const consolidated = blockers.find((b) => b.message.includes("Consolidated receipt"));
  assert.ok(consolidated, `expected a consolidated blocker: ${JSON.stringify(blockers)}`);
  assert.equal(consolidated?.code, "amex_line");
  assert.equal(consolidated?.href, `/receipts/reconcile?month=${MONTH}`);
});

test("href: gate 6/7 blockers deep-link the receipt's review page", () => {
  const blockers = validateMonthReadyForExportCoreDetailed(
    makeInput({
      crossMonthMatchedLines: [
        { statement_month: "2026-06", matched_receipt_id: "r-x" },
        { statement_month: "2026-07", matched_receipt_id: "r-x" },
      ],
      bundle: makeBundle({
        receipts: [makeReceipt({ id: "r-no-files", merchant: "NoFile Merchant" })],
      }),
      receiptFileCounts: new Map(),
    }),
  );
  assert.equal(
    blockers.find((b) => b.code === "cross_month")?.href,
    `/receipts/review/r-x?month=${MONTH}`,
  );
  assert.equal(
    blockers.find((b) => b.code === "missing_proof_file")?.href,
    `/receipts/review/r-no-files?month=${MONTH}`,
  );
});

test("href: gate 1.6 message_not_reviewed links the review page's preface anchor", () => {
  const blockers = validateMonthReadyForExportCoreDetailed(
    makeInput({
      exportBuild: { bundleBuiltAt: "2026-08-11T00:00:00Z", operatorMessageUpdatedAt: null },
    }),
  );
  assert.equal(
    blockers.find((b) => b.code === "message_not_reviewed")?.href,
    `/receipts/export/${MONTH}/review#preface`,
  );
});

// Gate 5 detail: per-receipt blockers with links when blockerReceipts is
// present; the aggregate count (no link) only as a fallback when it isn't.
test("gate 5: per-receipt detail replaces the aggregate count and links each receipt", () => {
  const detail = [
    { receiptId: "r-a", merchant: "izmicworld", checkTypes: ["missing_category", "missing_amount"] },
    { receiptId: "r-b", merchant: null, checkTypes: ["missing_receipt"] },
  ];
  const blockers = validateMonthReadyForExportCoreDetailed(
    makeInput({ complianceSummary: { blockers: 3, warnings: 0, blockerReceipts: detail } }),
  );
  const compliance = blockers.filter((b) => b.code === "compliance");
  assert.equal(compliance.length, 2, `one blocker per receipt: ${JSON.stringify(compliance)}`);
  assert.ok(
    compliance.some(
      (b) =>
        // The gate echoes the detail's checkTypes verbatim; sorting is
        // summarizeOpenChecksForExport's job (pinned in compliance.test.ts).
        b.message ===
        "Receipt izmicworld: 2 open compliance check(s) — missing_category, missing_amount" &&
        b.href === `/receipts/review/r-a?month=${MONTH}`,
    ),
    `per-receipt message + deep-link: ${JSON.stringify(compliance)}`,
  );
  // merchant null → receipt id in the label.
  assert.ok(
    compliance.some(
      (b) =>
        b.message === "Receipt r-b: 1 open compliance check(s) — missing_receipt" &&
        b.href === `/receipts/review/r-b?month=${MONTH}`,
    ),
    `null merchant falls back to the id: ${JSON.stringify(compliance)}`,
  );
});

test("gate 5: without per-receipt detail the aggregate message still fires (no href)", () => {
  const blockers = validateMonthReadyForExportCoreDetailed(
    makeInput({ complianceSummary: { blockers: 2, warnings: 0, blockerReceipts: [] } }),
  );
  const compliance = blockers.filter((b) => b.code === "compliance");
  assert.equal(compliance.length, 1);
  assert.equal(compliance[0]!.message, "2 open compliance blocker(s) on receipts in 2026-06");
  assert.equal(compliance[0]!.href, undefined);
});
