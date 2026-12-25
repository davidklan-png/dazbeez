import test from "node:test";
import assert from "node:assert/strict";
import {
  statementCompletenessMessage,
  validateAmexLinesForSignoff,
  validateAmexLinesForSignoffDetailed,
} from "@/lib/receipts/reconciliation-signoff";
import { computeBlockingLineIds } from "@/components/receipts/reconcile/reconcile-screen";
import type { AmexStatementLine, ReceiptRecord } from "@/lib/receipts/types";
import type { ReceiptAttendeeDirectoryEntry } from "@/lib/receipts/attendee-directory";

// Attendee-directory fixtures (migration 0022). EMPTY_DIR = nothing resolves
// (so attendee-present + requires-attendees lines would block on resolution,
// unless the line has no attendees at all). ATTENDEES_DIR resolves Alice & Bob.
const EMPTY_DIR: ReceiptAttendeeDirectoryEntry[] = [];
const ATTENDEES_DIR: ReceiptAttendeeDirectoryEntry[] = [
  { id: 1, company: "C", title: "T", name: "Alice" },
  { id: 2, company: "C", title: "T", name: "Bob" },
];

function makeLine(overrides: Partial<AmexStatementLine> = {}): AmexStatementLine {
  return {
    revision: 0,
    id: "line-1",
    statement_month: "2026-07",
    transaction_date: "2026-07-15",
    posting_date: null,
    merchant: "TEST MERCHANT",
    amount_minor: 1000,
    currency: "JPY",
    amex_reference: "REF001",
    matched_receipt_id: null,
    match_status: "confirmed",
    raw_json: "{}",
    created_at: "2026-07-15T00:00:00Z",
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
    expense_category_code: null,
    re_review_needed: 0,
    updated_at: null,
    ...overrides,
  };
}

function makeReceipt(overrides: Partial<ReceiptRecord> = {}): ReceiptRecord {
  return {
    revision: 0,
    id: "r-1",
    captured_at: "2026-07-15T10:00:00Z",
    captured_by: "test",
    source: "mobile_capture",
    original_filename: "r.jpg",
    payment_path: "AMEX",
    expense_type: "misc",
    transaction_date: "2026-07-15",
    merchant: "Test Merchant",
    amount_minor: 1000,
    currency: "JPY",
    tax_amount_minor: null,
    business_purpose: null,
    alcohol_present: 0,
    attendees_required: 0,
    status: "needs_review",
    original_r2_key: "receipts/2026/07/r-1/f.jpg",
    original_sha256: "abc",
    original_content_type: "image/jpeg",
    original_size_bytes: 1024,
    processed_r2_key: null,
    extraction_json: null,
    legacy: 0,
    exported_month: null,
    expense_category_code: null,
    deleted_at: null,
    deleted_by: null,
    delete_reason: null,
    created_at: "2026-07-15T10:00:00Z",
    updated_at: "2026-07-15T10:00:00Z",
    ...overrides,
  };
}

/** The statement the given lines came from: count and total match them, so
 *  the statement-completeness rule (migration 0049) stays silent. */
const statementFor = (lines: AmexStatementLine[]) => ({
  transaction_count: lines.length,
  statement_total_amount_cents: lines.reduce((sum, l) => sum + l.amount_minor, 0),
});

/** Clean on every per-line rule — only the statement-completeness rule (which
 *  belongs to no line) can block it. */
const cleanLine = (overrides: Partial<AmexStatementLine> = {}) =>
  makeLine({
    matched_receipt_id: null,
    match_status: "no_receipt",
    receipt_status: "no_receipt_required",
    receipt_missing_reason: "lost",
    expense_category_code: "office_supplies",
    ...overrides,
  });

test("signoff validator: no-receipt line uses line category", () => {
  const line = makeLine({
    matched_receipt_id: null,
    match_status: "no_receipt",
    receipt_status: "no_receipt_required",
    receipt_missing_reason: "lost",
    expense_category_code: "office_supplies",
  });
  const blockers = validateAmexLinesForSignoff([line], {}, new Map(), new Map(), EMPTY_DIR, statementFor([line]));
  // Office supplies doesn't require attendees; line category is set; no blockers.
  assert.deepEqual(blockers, []);
});

test("signoff validator: no-receipt line with null line category still blocks", () => {
  const line = makeLine({
    matched_receipt_id: null,
    match_status: "no_receipt",
    receipt_status: "no_receipt_required",
    receipt_missing_reason: "lost",
    expense_category_code: null,
  });
  const blockers = validateAmexLinesForSignoff([line], {}, new Map(), new Map(), EMPTY_DIR, statementFor([line]));
  assert.ok(blockers.some((b) => b.includes("missing expense category")));
});

test("signoff validator: receipt-linked line with null LINE category and categorized RECEIPT passes (dead-end fix)", () => {
  // The exact scenario the architect flagged: a receipt-linked line where
  // the line category was never set (and the new reconcile UI hides the
  // dropdown, so the user has no way to set it). The receipt has its own
  // category. Pre-fix this blocked signoff; post-fix it must pass.
  const line = makeLine({
    matched_receipt_id: "r-1",
    match_status: "confirmed",
    receipt_status: "matched",
    expense_category_code: null,
  });
  const receipt = makeReceipt({ id: "r-1", expense_category_code: "office_supplies" });
  const receiptMap = new Map([[receipt.id, receipt]]);

  const blockers = validateAmexLinesForSignoff(
    [line],
    {},
    new Map(),
    receiptMap,
    EMPTY_DIR,
    statementFor([line]),
  );
  assert.deepEqual(blockers, []);
});

test("signoff validator: receipt-linked line with categorized RECEIPT requiring attendees uses receipt attendees", () => {
  // Category trigger comes from the receipt (meeting requires attendees),
  // attendee names also come from the receipt. Must pass.
  const line = makeLine({
    matched_receipt_id: "r-1",
    match_status: "confirmed",
    receipt_status: "matched",
    expense_category_code: null,
  });
  const receipt = makeReceipt({ id: "r-1", expense_category_code: "meeting" });
  const receiptMap = new Map([[receipt.id, receipt]]);
  const receiptAttendeeMap = new Map([["r-1", ["Alice", "Bob"]]]);

  const blockers = validateAmexLinesForSignoff(
    [line],
    {},
    receiptAttendeeMap,
    receiptMap,
    ATTENDEES_DIR,
    statementFor([line]),
  );
  assert.deepEqual(blockers, []);
});

test("signoff validator: receipt-linked line with categorized RECEIPT but no attendees blocks on receipt category", () => {
  // Receipt category is `meeting` (requires attendees), no attendees on either
  // side. Blocker must fire (pre-fix this would have been missed when line
  // category was null — the trigger never fired).
  const line = makeLine({
    matched_receipt_id: "r-1",
    match_status: "confirmed",
    receipt_status: "matched",
    expense_category_code: null,
  });
  const receipt = makeReceipt({ id: "r-1", expense_category_code: "meeting" });
  const receiptMap = new Map([[receipt.id, receipt]]);

  const blockers = validateAmexLinesForSignoff(
    [line],
    {},
    new Map(),
    receiptMap,
    EMPTY_DIR,
    statementFor([line]),
  );
  assert.ok(blockers.some((b) => b.includes("requires attendees")));
});

test("signoff validator: meeting line with an unresolved attendee name blocks on the directory", () => {
  // Attendees ARE present (so "requires attendees" does not fire), but one name
  // doesn't resolve to the directory → company/title blocker (migration 0022).
  const line = makeLine({
    matched_receipt_id: "r-1",
    match_status: "confirmed",
    receipt_status: "matched",
    expense_category_code: null,
  });
  const receipt = makeReceipt({ id: "r-1", expense_category_code: "meeting" });
  const receiptMap = new Map([[receipt.id, receipt]]);
  const receiptAttendeeMap = new Map([["r-1", ["Alice", "Ghost"]]]);
  const blockers = validateAmexLinesForSignoff(
    [line],
    {},
    receiptAttendeeMap,
    receiptMap,
    ATTENDEES_DIR, // resolves Alice, NOT Ghost
    statementFor([line]),
  );
  assert.ok(
    blockers.some(
      (b) => b.includes("Ghost") && b.includes("not registered in the attendee directory"),
    ),
    JSON.stringify(blockers),
  );
});

test("signoff validator: direct line attendees also resolve against the directory", () => {
  // amexAttendees (line-level, no linked receipt) join the union and resolve too.
  const line = makeLine({
    matched_receipt_id: null,
    match_status: "no_receipt",
    receipt_status: "no_receipt_required",
    receipt_missing_reason: "lost",
    expense_category_code: "meeting",
  });
  const amexAttendees = { "line-1": ["Ghost"] };
  const blockers = validateAmexLinesForSignoff(
    [line],
    amexAttendees,
    new Map(),
    new Map(),
    ATTENDEES_DIR,
    statementFor([line]),
  );
  assert.ok(
    blockers.some(
      (b) => b.includes("Ghost") && b.includes("not registered in the attendee directory"),
    ),
    JSON.stringify(blockers),
  );
});

test("signoff validator: dangling match (matched_receipt_id set, receipt missing) falls back to line", () => {
  // receipt_id set but the receipt isn't in the map (deleted out-of-band).
  // Don't invent a new error; use the line's category as fallback.
  const line = makeLine({
    matched_receipt_id: "r-gone",
    match_status: "confirmed",
    receipt_status: "matched",
    expense_category_code: "office_supplies",
  });
  // Empty receiptMap — receipt was deleted.
  const blockers = validateAmexLinesForSignoff([line], {}, new Map(), new Map(), EMPTY_DIR, statementFor([line]));
  assert.deepEqual(blockers, []);
});

// ─── Consolidated receipts (multiple lines → one 領収書) ─────────────────────

function makeConsolidatedPair(receiptTotal: number) {
  const lineA = makeLine({
    id: "line-a",
    merchant: "HUB 東京オペラシティ店",
    amount_minor: 2864,
    matched_receipt_id: "r-hub",
    expense_category_code: "office_supplies",
  });
  const lineB = makeLine({
    id: "line-b",
    merchant: "HUB 東京オペラシティ店",
    amount_minor: 4185,
    matched_receipt_id: "r-hub",
    expense_category_code: "office_supplies",
  });
  const receipt = makeReceipt({
    id: "r-hub",
    merchant: "HUB 東京オペラシティ店",
    amount_minor: receiptTotal,
    expense_category_code: "office_supplies",
  });
  return { lines: [lineA, lineB], receiptMap: new Map([[receipt.id, receipt]]) };
}

test("signoff validator: consolidated receipt with exact group sum passes", () => {
  const { lines, receiptMap } = makeConsolidatedPair(2864 + 4185);
  const blockers = validateAmexLinesForSignoff(lines, {}, new Map(), receiptMap, EMPTY_DIR, statementFor(lines));
  assert.deepEqual(blockers, []);
});

test("signoff validator: consolidated receipt with mismatched group sum blocks", () => {
  const { lines, receiptMap } = makeConsolidatedPair(9999);
  const blockers = validateAmexLinesForSignoff(lines, {}, new Map(), receiptMap, EMPTY_DIR, statementFor(lines));
  assert.ok(
    blockers.some((b) => b.includes("Consolidated receipt") && b.includes("9999")),
    `expected consolidated-sum blocker, got: ${JSON.stringify(blockers)}`,
  );
});

test("signoff validator: single-line amount mismatch is NOT a consolidated blocker (unchanged behavior)", () => {
  const line = makeLine({
    matched_receipt_id: "r-1",
    amount_minor: 500,
    expense_category_code: "office_supplies",
  });
  const receipt = makeReceipt({ id: "r-1", amount_minor: 999, expense_category_code: "office_supplies" });
  const blockers = validateAmexLinesForSignoff(
    [line],
    {},
    new Map(),
    new Map([[receipt.id, receipt]]),
    EMPTY_DIR,
    statementFor([line]),
  );
  assert.deepEqual(blockers, []);
});

test("signoff validator: unmatched line still blocks on missing receipt confirmation regardless of category", () => {
  const line = makeLine({
    matched_receipt_id: null,
    match_status: "unmatched",
    receipt_status: "missing_receipt",
    expense_category_code: "office_supplies",
  });
  const blockers = validateAmexLinesForSignoff([line], {}, new Map(), new Map(), EMPTY_DIR, statementFor([line]));
  // Should have at least: unresolved match status, missing receipt requires reason.
  assert.ok(blockers.length >= 2, `expected at least 2 blockers, got: ${JSON.stringify(blockers)}`);
});

// ─── Blocking marks for the reconcile rail (TASK-040) ──────────────────────
// computeBlockingLineIds feeds the red "blocking" mark on reconcile rows: a
// line with ANY sign-off code firing blocks the month's sign-off. The
// attendeesByLineId input is the screen's OPTIMISTIC overlay — the mark must
// clear as soon as line-direct attendees are entered, before any reload.

test("blocking marks: uncategorized no-receipt line is blocking", () => {
  const line = makeLine({
    id: "line-uncat",
    match_status: "no_receipt",
    receipt_status: "no_receipt_required",
    receipt_missing_reason: "lost",
    expense_category_code: null,
  });
  const ids = computeBlockingLineIds([line], new Map(), {}, new Map(), EMPTY_DIR);
  assert.ok(ids.has("line-uncat"), JSON.stringify([...ids]));
});

test("blocking marks: attendee-requiring line with direct attendees (optimistic overlay) is NOT blocking", () => {
  const line = makeLine({
    id: "line-att",
    match_status: "no_receipt",
    receipt_status: "no_receipt_required",
    receipt_missing_reason: "lost",
    expense_category_code: "meeting",
  });
  const ids = computeBlockingLineIds(
    [line],
    new Map(),
    { "line-att": ["Alice", "Bob"] }, // optimistic overlay — typed, not yet reloaded
    new Map(),
    ATTENDEES_DIR,
  );
  assert.ok(!ids.has("line-att"), JSON.stringify([...ids]));
});

test("blocking marks: no-receipt line missing its reason is blocking", () => {
  const line = makeLine({
    id: "line-noreason",
    match_status: "no_receipt",
    receipt_status: "no_receipt_required",
    receipt_missing_reason: null,
    expense_category_code: "office_supplies",
  });
  const ids = computeBlockingLineIds([line], new Map(), {}, new Map(), EMPTY_DIR);
  assert.ok(ids.has("line-noreason"), JSON.stringify([...ids]));
});

test("blocking marks: clean line is not blocking", () => {
  const line = makeLine({
    id: "line-clean",
    match_status: "no_receipt",
    receipt_status: "no_receipt_required",
    receipt_missing_reason: "lost",
    expense_category_code: "office_supplies",
  });
  const ids = computeBlockingLineIds([line], new Map(), {}, new Map(), EMPTY_DIR);
  assert.equal(ids.size, 0, JSON.stringify([...ids]));
});

// ─── Stored lines vs. the statement (migration 0049) ────────────────────────
// Two identical charges used to collapse onto one row at import; the import
// reported success and nothing compared the stored lines with the statement,
// so a month sat one line short with every per-line rule green.
// statementCompletenessMessage is that comparison, and the sign-off validator
// emits its message FIRST, belonging to no single line.

const STATEMENT = { transaction_count: 2, statement_total_amount_cents: 3000 };

test("statementCompletenessMessage: stored lines equal the statement → null", () => {
  const lines = [makeLine({ amount_minor: 1000 }), makeLine({ amount_minor: 2000 })];
  assert.equal(statementCompletenessMessage(lines, STATEMENT), null);
});

test("statementCompletenessMessage: nothing stored and no statement → null (nothing to verify)", () => {
  assert.equal(statementCompletenessMessage([], null), null);
});

test("statementCompletenessMessage: a line short names both counts and totals and the remedy", () => {
  const message = statementCompletenessMessage([makeLine({ amount_minor: 1000 })], STATEMENT);
  assert.ok(message, "a short month must block");
  for (const part of [
    "1 statement line(s) totalling ¥1000",
    "2 transaction(s) totalling ¥3000",
    "Upload the same statement CSV again",
  ]) {
    assert.ok(message.includes(part), `message must contain "${part}": ${message}`);
  }
});

test("statementCompletenessMessage: same count with a wrong total still blocks", () => {
  const lines = [makeLine({ amount_minor: 1000 }), makeLine({ amount_minor: 2500 })];
  assert.match(
    statementCompletenessMessage(lines, STATEMENT) ?? "",
    /2 statement line\(s\) totalling ¥3500.*2 transaction\(s\) totalling ¥3000/,
  );
});

test("statementCompletenessMessage: an extra stored line blocks", () => {
  const lines = [
    makeLine({ amount_minor: 1000 }),
    makeLine({ amount_minor: 2000 }),
    makeLine({ amount_minor: 500 }),
  ];
  assert.match(
    statementCompletenessMessage(lines, STATEMENT) ?? "",
    /3 statement line\(s\).*2 transaction\(s\)/,
  );
});

test("statementCompletenessMessage: lines with no statement cannot be verified", () => {
  const message = statementCompletenessMessage([makeLine()], null);
  assert.match(message ?? "", /cannot be checked against the statement/);
});

test("statementCompletenessMessage: a statement with a null count or total never passes silently", () => {
  const line = [makeLine()];
  for (const artifact of [
    { transaction_count: null, statement_total_amount_cents: 1000 },
    { transaction_count: 1, statement_total_amount_cents: null },
    { transaction_count: null, statement_total_amount_cents: null },
  ]) {
    const message = statementCompletenessMessage(line, artifact);
    assert.match(
      message ?? "",
      /cannot be checked against the statement/,
      JSON.stringify(artifact),
    );
  }
});

test("signoff validator: a line-short month is blocked first, on no single line", () => {
  const line = cleanLine();
  const blockers = validateAmexLinesForSignoffDetailed(
    [line],
    {},
    new Map(),
    new Map(),
    EMPTY_DIR,
    STATEMENT,
  );
  assert.deepEqual(blockers, [
    { lineId: null, message: statementCompletenessMessage([line], STATEMENT) },
  ]);
});

test("signoff validator: completeness precedes the per-line blockers; a whole statement leaves them unchanged", () => {
  const unresolved = cleanLine({ match_status: "unmatched", receipt_status: "missing_receipt" });
  const short = validateAmexLinesForSignoffDetailed(
    [unresolved],
    {},
    new Map(),
    new Map(),
    EMPTY_DIR,
    STATEMENT,
  );
  assert.equal(short[0].lineId, null, "completeness is emitted first");
  assert.ok(short.slice(1).length > 0, "per-line blockers still follow");
  assert.ok(short.slice(1).every((b) => b.lineId === "line-1"));

  const whole = validateAmexLinesForSignoff(
    [unresolved],
    {},
    new Map(),
    new Map(),
    EMPTY_DIR,
    statementFor([unresolved]),
  );
  assert.deepEqual(whole, short.slice(1).map((b) => b.message));
  assert.deepEqual(
    validateAmexLinesForSignoff([cleanLine()], {}, new Map(), new Map(), EMPTY_DIR, statementFor([cleanLine()])),
    [],
  );
});
