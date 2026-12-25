export type { ExpenseCategoryCode } from "./categories";

export type PaymentPath = "AMEX" | "CASH" | "DIGITAL" | "UNKNOWN";

export type ExpenseType =
  | "meeting-no-alcohol"
  | "entertainment-alcohol"
  | "transportation"
  | "books"
  | "research"
  | "insurance"
  | "software"
  | "telecom"
  | "office_supplies"
  | "travel"
  | "business_trip"
  | "misc"
  | "UNKNOWN";

export type ReceiptStatus =
  | "captured"
  | "needs_review"
  | "reviewed"
  | "reconciled"
  | "exported"
  | "archived";

// Internal extraction-queue state (ADR 0001). Distinct from ReceiptStatus,
// which is the user-facing lifecycle. A receipt can be status='captured' with
// extraction_state 'captured' | 'queued' | 'processing' — all of which mean
// "pending processing" — until the Mac consumer produces fields and advances
// it to status='needs_review' with extraction_state='processed'.
export type ExtractionState =
  | "captured"
  | "queued"
  | "processing"
  | "processed"
  | "failed";

/** States where a capture is enqueued/in-flight but not yet processed. */
export const PENDING_EXTRACTION_STATES: readonly ExtractionState[] = [
  "captured",
  "queued",
  "processing",
];

export type AmexMatchStatus =
  | "unmatched"
  | "matched"
  | "confirmed"
  | "no_receipt";

export type AmexExpenseCategory =
  | "meeting_no_alcohol"
  | "entertainment_alcohol"
  | "transportation"
  | "books"
  | "research"
  | "insurance"
  | "software"
  | "telecom"
  | "office_supplies"
  | "travel"
  | "business_trip"
  | "misc"
  | "unknown";

export type AmexCategoryStatus = "uncategorized" | "suggested" | "confirmed";

export type AmexReceiptStatus =
  | "missing_receipt"
  | "matched"
  | "no_receipt_required"
  | "receipt_not_available";

export type AmexBusinessTripStatus =
  | "not_applicable"
  | "candidate"
  | "confirmed"
  | "excluded";

export type AmexArtifactImportStatus =
  | "uploaded"
  | "parsed"
  | "failed"
  | "replaced"
  | "archived";

export type BusinessTripStatus =
  | "candidate"
  | "confirmed"
  | "rejected"
  | "exported";

export type ExportStatus = "draft" | "finalized";

export type AmexReconciliationStatus = "draft" | "finalized";

export type AuditAction =
  | "receipt.uploaded"
  | "receipt.created"
  | "receipt.updated"
  | "receipt.extracted"
  | "receipt.extraction_requested"
  | "receipt.extraction_completed"
  | "receipt.extraction_denied"
  | "receipt.extraction_date_deferred"
  | "receipt.extraction_failed"
  | "receipt.extraction_enqueued"
  // Backlog #22: terminal render failure + deliberate operator recovery.
  | "receipt.render_failed"
  | "receipt.render_retry"
  | "receipt.reviewed"
  | "receipt.reconciled"
  | "receipt.exported"
  | "receipt.archived"
  | "receipt.deleted"
  | "receipt.restored"
  | "receipt.finalized"
  | "receipt.file_downloaded"
  | "receipt.search_performed"
  | "receipt.compliance_checked"
  | "receipt.duplicate_merge_applied"
  | "amex.imported"
  | "amex.artifact_created"
  | "amex.line_categorized"
  | "amex.reconciled"
  | "amex.business_trip_detected"
  | "amex.reconciliation_signed_off"
  | "amex.reconciliation_amended"
  | "amex_statement.uploaded"
  | "amex_statement.parsed"
  | "amex_statement.import_failed"
  | "amex_statement.failed_artifact_purged"
  // TASK-037 (2026-10-05): a 'replaced'/'failed' artifact purge skipped rows
  // that still own lines (the orphaning mechanism of the 2610 double import),
  // and a supersede flipped an artifact to 'replaced' while deleting its
  // superseded lines.
  | "amex_statement.replaced_artifact_lines_deleted"
  | "amex_statement.orphan_lines_purged"
  | "amex_statement.line_updated"
  | "amex_statement.line_reconciled"
  | "export.created"
  | "export.generated"
  | "export.finalized"
  | "export.revision_created"
  | "export.downloaded"
  | "export.deleted"
  | "export.deleted.admitted"
  | "export.message_updated"
  | "export.notification_sent"
  | "export.notification_failed"
  | "export.notification_test"
  | "export.delivery_admitted"
  | "export.delivery_sent"
  | "export.delivery_failed"
  | "export.delivery_override"
  | "export.delivery_redelivery"
  | "export.delivery_blocked"
  | "archive.created"
  | "settings.updated"
  | "settings.notification_recipient_changed"
  | "settings.notification_cc_recipient_changed"
  | "receipt.export_statement_month_assigned"
  | "receipt.export_statement_month_overridden"
  | "receipt.export_statement_month_rolled_forward"
  | "receipt.proof_uploaded"
  // ADR 0011 Phase B: the Mac consumer deposited the rendered derivative of an
  // email_body receipt's body (the MLX-consumable PDF/PNG). Filed as an
  // is_original=false `processed` receipt_files row; extraction_r2_key set and
  // the receipt enqueued for MLX extraction.
  | "receipt.render_uploaded"
  // ADR 0008 one-time policy migration (window → calendar month). Replaces the
  // ADR 0006 _window_drift action — calendar membership has no AMEX-line
  // dependency, so drift detection is retired.
  | "receipt.export_statement_month_policy_migrated"
  // Attendee directory (migration 0022): a new entry registered from the
  // review UI. Attended identity = directory name; company/title NOT NULL.
  | "attendee_directory.created"
  | "attendee_directory.updated"
  // Business trips as first-class entities (ADR 0010). The trip screen owns
  // the lifecycle; detection only suggests ('candidate').
  | "business_trip.created"
  | "business_trip.updated"
  | "business_trip.confirmed"
  | "business_trip.rejected"
  | "business_trip.members_changed"
  // Email receipt intake (ADR 0011). promote/reject are human actions on
  // email_receipt_intake rows; newValueJson carries the SPF/DKIM verdicts so
  // "who let this unauthenticated sender in" stays answerable in the trail.
  | "email_intake.promoted"
  | "email_intake.rejected"
  // ADR 0011 Phase B follow-up: the auto-promote allowlist is managed from a
  // Settings page (trusted_intake_senders table). This list IS the safety gate
  // for a zero-human-review auto-promotion path, so every add/remove is audited.
  | "trusted_sender.added"
  | "trusted_sender.removed"
  // ADR 0011 follow-up 2026-07-22: operator-managed sender blocklist. Future
  // mail from blocked senders is recorded as metadata-only rejected rows.
  | "blocked_sender.added"
  | "blocked_sender.removed"
  // Category pattern rules: the operator accepted a proposed rule, removed an
  // active one, or dismissed a proposal (so it won't re-surface). Rules never
  // auto-set expense_category_code — these audit the rule lifecycle only.
  | "category_rule.created"
  | "category_rule.removed"
  | "category_rule.dismissed";

// ─── Compliance: source / preservation / qualified-invoice ────────────────

export type SourceType =
  | "paper_scanned"
  | "electronic_receipt"
  | "digital_invoice"
  | "credit_card_statement"
  | "email_attachment"
  | "email_body"
  | "manual_upload"
  | "amex_csv";

export type PreservationStatus =
  | "captured"
  | "needs_metadata"
  | "needs_review"
  | "reviewed"
  | "exported"
  | "archived"
  | "superseded"
  | "deleted";

export type QualifiedInvoiceStatus =
  | "not_checked"
  | "not_applicable"
  | "valid"
  | "invalid"
  | "missing_registration_number"
  | "unregistered_counterparty"
  | "needs_review";

export type InvoiceRegistrationStatus =
  | "unchecked"
  | "format_valid"
  | "format_invalid"
  | "lookup_skipped"
  | "lookup_confirmed"
  | "lookup_failed";

export type ComplianceCheckType =
  | "missing_transaction_date"
  | "missing_amount"
  | "missing_counterparty"
  | "missing_category"
  | "missing_receipt"
  | "missing_attendees"
  | "missing_invoice_registration_number"
  | "invoice_registration_invalid"
  | "missing_tax_rate"
  | "missing_tax_amount"
  | "electronic_transaction_missing_original"
  | "scanner_preservation_metadata_incomplete"
  | "export_blocker";

export type ComplianceCheckStatus = "open" | "resolved" | "ignored_with_reason";
export type ComplianceCheckSeverity = "info" | "warning" | "blocker";

export type ReceiptFileRole =
  | "original"
  | "processed"
  | "proof_copy"
  | "back_side"
  | "continuation"
  | "related_invoice"
  | "statement"
  | "export_artifact";

// ─── Database row shapes ───────────────────────────────────────────────────

export interface ReceiptRecord {
  revision: number;
  id: string;
  captured_at: string;
  captured_by: string;
  source: string;
  original_filename: string | null;
  payment_path: PaymentPath;
  expense_type: ExpenseType;
  transaction_date: string | null;
  merchant: string | null;
  amount_minor: number | null;
  currency: string;
  tax_amount_minor: number | null;
  business_purpose: string | null;
  alcohol_present: number;
  attendees_required: number;
  status: ReceiptStatus;
  original_r2_key: string;
  original_sha256: string;
  original_content_type: string;
  original_size_bytes: number;
  processed_r2_key: string | null;
  extraction_json: string | null;
  legacy: number;
  exported_month: string | null;
  // Statement-cycle membership (0020_export_statement_month.sql, ADR 0006).
  // Sticky, stored assignment for non-AMEX receipts: the statement month whose
  // cycle window covers transaction_date. NULL/undefined = awaiting (date
  // beyond newest close) or N/A (AMEX/UNKNOWN). Unread until PR #2 flips
  // buildExportBundle. Optional (matches the 0013-0016 additive-column style).
  export_statement_month?: string | null;
  expense_category_code: string | null;
  deleted_at: string | null;
  deleted_by: string | null;
  delete_reason: string | null;
  retention_until?: string | null;
  legal_hold?: number;
  // Compliance metadata (0014_compliance.sql)
  source_type?: SourceType | null;
  preservation_status?: PreservationStatus | null;
  confirmed_at?: string | null;
  confirmed_by?: string | null;
  invoice_registration_number?: string | null;
  invoice_registration_status?: InvoiceRegistrationStatus | null;
  qualified_invoice_status?: QualifiedInvoiceStatus;
  tax_rate?: string | null;
  counterparty_name?: string | null;
  search_text?: string | null;
  compliance_warnings_json?: string | null;
  // Extraction queue state (0016_extraction_queue.sql, ADR 0001)
  extraction_state?: ExtractionState;
  extraction_enqueued_at?: string | null;
  // Backlog #20 (0038): set when enqueueExtractionJob returned false, so a queue
  // outage is distinguishable from a forgotten enqueue (both otherwise look like
  // captured + enqueued_at NULL). NULL when the enqueue succeeded or was never
  // attempted (needs_render path). See lib/receipts/capture.ts.
  extraction_enqueue_failed_at?: string | null;
  extraction_processed_at?: string | null;
  extraction_attempts?: number;
  extraction_processor?: string | null;
  // Render pipeline (0028_receipt_render_pipeline.sql, ADR 0011 Phase B).
  // extraction_r2_key: the Mac-rendered PDF/PNG of an email_body receipt's raw
  // body; NULL until render completes. /file serves it in preference to
  // original_r2_key. needs_render: 1 for email_body receipts awaiting Mac
  // render before MLX extraction; excluded from the pending-extraction query.
  extraction_r2_key?: string | null;
  needs_render?: number;
  created_at: string;
  updated_at: string;
}

/**
 * ADR 0011: an inbound email receipt awaiting human triage. Lives in
 * `email_receipt_intake`, NOT `receipt_records` — nothing here is a tax
 * record until a human promotes it (which calls createReceiptRecord). The
 * attachment_* fields are all nullable: a body-only email, or one whose
 * attachment failed validation, is still recorded (so it's visible in the
 * inbox) but has nothing to promote. No retention_until / legal_hold on this
 * shape by design (see migration 0024).
 */
export type EmailIntakeStatus = "pending_triage" | "promoted" | "rejected";

export interface EmailReceiptIntake {
  arrived_at: string | null;
  id: string;
  received_at: string;
  from_address: string;
  to_address: string | null;
  subject: string | null;
  spf_pass: number;
  dkim_pass: number;
  attachment_r2_key: string | null;
  attachment_sha256: string | null;
  attachment_content_type: string | null;
  attachment_size_bytes: number | null;
  attachment_filename: string | null;
  status: EmailIntakeStatus;
  reject_reason: string | null;
  promoted_receipt_id: string | null;
  raw_headers_json: string | null;
  // ADR 0011 Phase A body capture. Both nullable (older rows / no body part).
  // body_truncated is 1 if EITHER body was cut at the capture cap. Intake-side
  // metadata only — does not flow into receipt_records on promote.
  body_text: string | null;
  body_html: string | null;
  body_truncated: number;
  created_at: string;
  // ADR 0011 follow-up: the exact normalized blocklist key that matched at
  // intake-time rejection. NULL for non-blocked rows and historical rows.
  blocked_sender_email?: string | null;
}

export interface ReceiptAttendee {
  id: string;
  receipt_id: string;
  attendee_name: string;
  company: string | null;
  relationship: string | null;
  is_dazbeez_employee: number;
  notes: string | null;
  created_at: string;
}

export interface AmexStatementLine {
  revision: number;
  id: string;
  statement_month: string;
  transaction_date: string;
  posting_date: string | null;
  merchant: string;
  amount_minor: number;
  currency: string;
  amex_reference: string | null;
  matched_receipt_id: string | null;
  match_status: AmexMatchStatus;
  raw_json: string;
  created_at: string;
  // Occurrence of this line's no-reference identity within the statement
  // (migration 0049): 1 for the first row with this (transaction_date,
  // amount_minor, merchant, cardholder_name), 2 for the second genuinely
  // identical charge, and so on. Always 1 for lines with a reference. Rows
  // stored before 0049 keep the default 1.
  occurrence: number;
  // Extended fields (added in migration 0005)
  statement_artifact_id: string | null;
  cardholder_name: string | null;
  cardholder_flag: string | null;
  payment_type: string | null;
  prepayment_flag: string | null;
  memo: string | null;
  // Foreign-currency detail parsed from memo (migration 0026). For an
  // overseas-billed charge the statement reports only the JPY-converted total
  // in amount_minor; these hold the original foreign amount / FX rate parsed
  // off the memo so reconciliation can match a USD (etc.) receipt against
  // foreign_amount_minor instead of the JPY total. memo_currency_parse_status:
  // NULL/undefined = no 現地通貨額 marker (ordinary JPY line), 'parsed' =
  // extracted, 'unparsed' = marker present but extraction failed or the
  // FX-rate cross-check failed (amber pill in reconcile UI). Optional +
  // nullable: rows predating 0026 (or backfill) have them NULL.
  foreign_amount_minor?: number | null;
  foreign_currency?: string | null;
  foreign_exchange_rate?: number | null;
  memo_currency_parse_status?: "parsed" | "unparsed" | null;
  raw_csv_line_number: number | null;
  source_file_sha256: string | null;
  imported_at: string | null;
  expense_category: AmexExpenseCategory;
  category_status: AmexCategoryStatus;
  receipt_status: AmexReceiptStatus;
  receipt_missing_reason: string | null;
  business_trip_id: string | null;
  business_trip_status: AmexBusinessTripStatus;
  expense_category_code: string | null;
  re_review_needed: 0 | 1;
  updated_at: string | null;
}

export interface AmexStatementArtifact {
  id: string;
  statement_month: string;
  payment_due_date: string | null;
  card_name: string | null;
  original_filename: string | null;
  r2_key: string;
  mime_type: string;
  encoding: string | null;
  sha256_hash: string;
  file_size_bytes: number;
  uploaded_by: string;
  uploaded_at: string;
  import_status: AmexArtifactImportStatus;
  row_count: number | null;
  transaction_count: number | null;
  statement_total_amount_cents: number | null;
  parsed_total_amount_cents: number | null;
  validation_errors_json: string | null;
  retention_until?: string | null;
  legal_hold?: number;
  created_at: string;
  updated_at: string;
}

export interface DashboardAlertDismissal {
  id: string;
  alert_type: string;
  alert_key: string;
  dismissed_by: string;
  dismissed_at: string;
  expires_at: string;
  created_at: string;
}

export interface AmexLineAttendee {
  id: string;
  amex_statement_line_id: string;
  attendee_name: string;
  company: string | null;
  relationship: string | null;
  is_dazbeez_employee: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface BusinessTripReport {
  revision: number;
  id: string;
  trip_name: string | null;
  cardholder_name: string;
  start_date: string;
  end_date: string;
  primary_location: string | null;
  status: BusinessTripStatus;
  purpose: string | null;
  created_at: string;
  updated_at: string;
}

export interface BusinessTripReportLine {
  id: string;
  business_trip_report_id: string;
  amex_statement_line_id: string;
  created_at: string;
}

export interface ReceiptExport {
  id: string;
  export_month: string;
  status: ExportStatus;
  archive_r2_key: string | null;
  manifest_r2_key: string | null;
  archive_sha256: string | null;
  created_by: string;
  created_at: string;
  finalized_at: string | null;
  retention_until?: string | null;
  legal_hold?: number;
  // Revisioning + manifest hashing (0014_compliance.sql)
  export_revision?: number;
  supersedes_export_id?: string | null;
  correction_reason?: string | null;
  finalized_by?: string | null;
  finalization_hash?: string | null;
  manifest_sha256?: string | null;
  // When the draft's bundle was last (re)built in R2 (0019). NULL on rows
  // predating 0019; the UI falls back to created_at.
  bundle_built_at?: string | null;
  // Sealed proofs ZIP (0021_export_proofs). The 5th bundle artifact; NULL until
  // the rebuild builds the zip. The download route serves it via file=proofs.
  proofs_r2_key?: string | null;
  proofs_sha256?: string | null;
  // AMEX payment-due date snapshotted at bundle-build time (0035). The download
  // route names the AMEX 照合CSV from this, not a live lookup of the current
  // statement artifact — so a sealed export's filename is tied to the immutable
  // revision. NULL on rows predating 0035 (legacy ASCII filename fallback).
  payment_due_date?: string | null;
  // Denormalised delivery state for list queries (0036). NULL on rows
  // predating 0036 and on sealed-but-never-sent exports. The send path writes
  // it in the same D1 transaction as the export_deliveries row.
  delivery_generation?: number;
  current_delivery_attempt_id?: string | null;
  delivery_state?: "delivered" | "sealed_undelivered" | "pending" | null;
  // Operator free-text message for the month's pack (0037). One stored value,
  // two surfaces (O7): injected into 【今月のご連絡】 inside the sealed ZIP at
  // build time, and into the delivery email body at send time. NULL when no
  // message.
  operator_message?: string | null;
  // operator_message_updated_at is the DECISION timestamp — it records the last
  // time the operator made an explicit preface decision (saving text, or "no
  // message this month" which stores NULL text + this timestamp). It is written
  // ONLY by updateExportOperatorMessage (the PATCH /message route). recordExportBundle
  // (rebuild + finalize) deliberately does NOT write it — doing so at rebuild would
  // forge a decision the operator never made. NULL therefore reliably means "never
  // decided," which the finalize gate asserts two ways:
  //   - message_not_reviewed fires when this is NULL on an open draft (force a
  //     decision before sealing — the 2026-06 loss fix).
  //   - message_stale fires when this is set AND > bundle_built_at (the preface is
  //     frozen into the sealed bytes at build, so an edit after the build makes the
  //     bundle stale). A rebuild clears staleness because bundle_built_at advances
  //     past this timestamp — no lockstep write needed (the old lockstep was removed
  //     because it forged decisions; see db.ts recordExportBundle + the
  //     operator-message-contract test).
  operator_message_updated_at?: string | null;
  // ── Seal boundary (0042) ──────────────────────────────────────────────────
  // Active build claim: a fresh unpredictable token (also the attempt's R2
  // build namespace) plus its D1-clock-derived expiry (unix epoch seconds).
  // NULL/absent = no claim; an EXPIRED claim is inert — every SQL predicate
  // ignores it and the publication CAS refuses it.
  sealing_token?: string | null;
  sealing_expires_at?: number | null;
  /** The build id whose artifacts this row published (NULL = legacy export-ID
   *  paths, pre-0042). Derived download keys resolve under this namespace. */
  bundle_build_id?: string | null;
}

/**
 * One monthly-pack delivery attempt (Phase B; 0036_export_deliveries). One row
 * per HTTP send to Resend; `attempt_id` groups the automatic retries of a
 * single operator-initiated send (shared idempotency key). The sealed artifact
 * is immutable — a failed attempt never touches the seal, only the month's
 * delivery_state (retryable sealed_undelivered). See lib/receipts/delivery-state.ts.
 */
export interface ExportDelivery {
  id: string;
  export_id: string;
  attempt_id: string;
  idempotency_key: string;
  state: "pending" | "sent" | "failed" | "ambiguous";
  payload_json?: string | null;
  admission_generation?: number | null;
  to_address: string;
  cc_address: string | null;
  subject: string;
  body: string;
  operator_message: string | null;
  zip_filename: string;
  zip_sha256: string;
  zip_bytes: number;
  provider_message_id: string | null;
  error: string | null;
  created_at: string;
  completed_at: string | null;
}

/**
 * Per-item audit trail for an export bundle (0017_export_integrity.sql).
 * One row per receipt or AMEX line that shipped in a specific export.
 * Populated at bundle-build time; consulted by finalizeExport to mark
 * receipts status='exported' and by the cross-month finalize gate.
 */
export interface ReceiptExportItem {
  id: string;
  export_id: string;
  item_type: "receipt" | "amex_line";
  item_id: string;
  created_at: string;
}

// ─── Compliance row shapes ────────────────────────────────────────────────

export interface ReceiptFile {
  id: string;
  object_type: string;
  object_id: string;
  role: ReceiptFileRole;
  r2_bucket: string;
  r2_key: string;
  original_filename: string;
  content_type: string;
  file_size_bytes: number;
  sha256_hash: string;
  uploaded_by: string;
  uploaded_at: string;
  is_original: number;
  created_at: string;
  updated_at: string;
}

export interface ComplianceCheck {
  id: string;
  object_type: string;
  object_id: string;
  check_type: ComplianceCheckType;
  status: ComplianceCheckStatus;
  severity: ComplianceCheckSeverity;
  message: string;
  details_json: string | null;
  checked_at: string;
  resolved_at: string | null;
  resolved_by: string | null;
  created_at: string;
}

export interface ComputedCheck {
  checkType: ComplianceCheckType;
  severity: ComplianceCheckSeverity;
  message: string;
  details?: Record<string, unknown>;
}

export type InvoiceNumberRequirementMode = "disabled" | "warning" | "blocker";

export type PaperOriginalDiscardPolicy =
  | "retain_until_accountant_confirms"
  | "retain_indefinitely"
  | "permit_discard_after_scan";

export interface ComplianceSettings {
  business_name: string;
  taxpayer_type: string;
  retention_years: number;
  require_attendees_for_meeting: boolean;
  require_attendees_for_entertainment: boolean;
  invoice_number_requirement_mode: InvoiceNumberRequirementMode;
  export_block_on_warnings: boolean;
  paper_original_discard_policy: PaperOriginalDiscardPolicy;
  statement_expected_day: number;
  // Operator policy (2026-07): many JP receipts declare tax-included totals
  // only; the breakdown is auxiliary, not nagged for by default. Flip to true
  // to re-enable the missing_tax_rate / missing_tax_amount warnings.
  track_tax_breakdown: boolean;
  /** Notification recipient email (Settings → Compliance). Empty = use the
   *  ACCOUNTANT_EMAIL var fallback. */
  notification_recipient: string;
  /** Cc (business-manager) recipient for the monthly pack delivery (Change 5;
   *  D15/§15). Empty = the Cc field is omitted from the Resend payload. No env
   *  fallback. */
  notification_cc_recipient: string;
  /** Email-only signature appended to the delivery email body AFTER the sealed
   *  pack notice's closing line (delivery-composer decision 3). Stored as a
   *  trimmed string (empty when unset); the composer maps empty → null at the
   *  email boundary. Does NOT enter the sealed pack notice (buildPackNotice is
   *  unchanged) — it is a transport-layer adornment on the delivery email only. */
  delivery_signature: string;
  /** Reply-To for the monthly pack delivery email. Distinct from the From
   *  address (which is a no-reply-style verified sender on the Resend domain) so
   *  an accountant's reply lands in the operator's inbox, not the public intake
   *  address that auto-ingests as a receipt. Empty = the Reply-To field is
   *  omitted from the Resend payload entirely (never reply_to: null / ""). */
  delivery_reply_to: string;
  /**
   * Homebase location signals (ADR 0010 D3). A merchant whose string carries
   * one of these is treated as an at-homebase charge (not a trip anchor).
   * Default reproduces the former hardcoded TOKYO_SIGNALS list verbatim —
   * zero behavior change until the operator edits Settings → Compliance.
   * Stored as a JSON array string under key `homebase_signals`.
   */
  homebase_signals: string[];
}

export interface AmexReconciliation {
  id: string;
  statement_month: string;
  statement_artifact_id: string | null;
  status: AmexReconciliationStatus;
  manifest_r2_key: string | null;
  manifest_sha256: string | null;
  line_count: number;
  matched_count: number;
  no_receipt_count: number;
  created_by: string;
  created_at: string;
  finalized_by: string | null;
  finalized_at: string | null;
  retention_until?: string | null;
  legal_hold?: number;
}

export interface ReceiptAuditEntry {
  id: string;
  actor: string;
  action: AuditAction;
  object_type: string;
  object_id: string;
  old_value_json: string | null;
  new_value_json: string | null;
  created_at: string;
}

// ─── Input/payload shapes ──────────────────────────────────────────────────

export interface CreateReceiptInput {
  capturedBy: string;
  source?: string;
  sourceType?: SourceType;
  originalFilename?: string;
  paymentPath?: PaymentPath;
  expenseType?: ExpenseType;
  transactionDate?: string;
  merchant?: string;
  amountMinor?: number;
  currency?: string;
  taxAmountMinor?: number;
  businessPurpose?: string;
  alcoholPresent?: boolean;
  originalR2Key: string;
  originalSha256: string;
  originalContentType: string;
  originalSizeBytes: number;
  // Lifecycle status to insert at. Defaults to 'needs_review' (legacy /
  // synchronous path). The async capture path (ADR 0001) passes 'captured',
  // which also seeds extraction_state='captured' (pending processing).
  status?: ReceiptStatus;
  // Mobile-capture provenance (backlog #18 merge — createMobileReceiptRecord's
  // divergent INSERT folded in). device_id/client_capture_id/captured_at_client/
  // upload_origin are written to receipt_records columns; the 0015 partial
  // UNIQUE index on (device_id, client_capture_id) enforces idempotency AT
  // INSERT. Browser keys instead use actor scope when device_id is NULL (0046).
  // app_version/note are audit-JSON ONLY (never columns) — the receipt.uploaded
  // audit emits them when present, or mobile captures lose device provenance
  // (same class of loss the promote path guards against via SPF/DKIM).
  deviceId?: string;
  clientCaptureId?: string;
  // Browser request identity at INSERT, independent of later operator edits.
  captureRequestFingerprint?: string;
  capturedAtClient?: string | null;
  uploadOrigin?: string;
  appVersion?: string | null;
  note?: string | null;
}

export interface UpdateReceiptInput {
  paymentPath?: PaymentPath;
  expenseType?: ExpenseType;
  expenseCategoryCode?: string | null;
  transactionDate?: string | null;
  merchant?: string | null;
  amountMinor?: number | null;
  currency?: string;
  taxAmountMinor?: number | null;
  businessPurpose?: string | null;
  alcoholPresent?: boolean;
  status?: ReceiptStatus;
  processedR2Key?: string | null;
  extractionJson?: string | null;
  exportedMonth?: string | null;
  // ADR 0006: discretionary override of the sticky export_statement_month.
  // Server asserts the target month is open (no finalized reconciliation)
  // before applying; audited as receipt.export_statement_month_overridden.
  exportStatementMonth?: string | null;
  // Compliance fields (0014_compliance.sql)
  sourceType?: SourceType | null;
  invoiceRegistrationNumber?: string | null;
  counterpartyName?: string | null;
  taxRate?: string | null;
  qualifiedInvoiceStatus?: QualifiedInvoiceStatus | null;
  // Extraction queue state (0016_extraction_queue.sql, ADR 0001)
  extractionState?: ExtractionState;
  extractionEnqueuedAt?: string | null;
  extractionProcessedAt?: string | null;
  extractionAttempts?: number;
  extractionProcessor?: string | null;
}

export interface CreateAttendeeInput {
  attendeeName: string;
  company?: string;
  relationship?: string;
  isDazbeezEmployee?: boolean;
  notes?: string;
}

export interface ImportAmexLineInput {
  statementMonth: string;
  transactionDate: string;
  postingDate?: string;
  merchant: string;
  amountMinor: number;
  currency?: string;
  amexReference?: string;
  // 1-based occurrence among rows sharing this row's no-reference identity.
  // Assigned by withOccurrences() at the top of importAmexLines; callers that
  // build inputs leave it unset.
  occurrence?: number;
  rawJson: string;
  // Extended fields from Netアンサー parser
  statementArtifactId?: string;
  cardholderName?: string;
  cardholderFlag?: string;
  paymentType?: string;
  prepaymentFlag?: string;
  memo?: string;
  // Foreign-currency detail parsed from memo (migration 0026). See
  // AmexStatementLine for semantics. Undefined on rows with no foreign data.
  foreignAmountMinor?: number | null;
  foreignCurrency?: string | null;
  foreignExchangeRate?: number | null;
  memoCurrencyParseStatus?: "parsed" | "unparsed" | null;
  rawCsvLineNumber?: number;
  sourceFileSha256?: string;
  // Set on rows the parser identifies as real charges with no receipt
  // possible (e.g. annual card fees with no 利用日). Only applied on first
  // insert — see importAmexLines, which never overwrites reconciliation
  // state (receipt_status/receipt_missing_reason) on re-import.
  receiptStatus?: AmexReceiptStatus;
  receiptMissingReason?: string;
}

export interface CreateAmexArtifactInput {
  statementMonth: string;
  paymentDueDate: string | null;
  cardName: string | null;
  originalFilename: string;
  r2Key: string;
  encoding: string | null;
  sha256Hash: string;
  fileSizeBytes: number;
  uploadedBy: string;
  statementTotalAmountCents: number | null;
  parsedTotalAmountCents: number | null;
  transactionCount: number;
  rowCount: number;
  validationErrors: string[];
  importStatus: AmexArtifactImportStatus;
}

export interface UpdateAmexLineCategoryInput {
  expenseCategory?: AmexExpenseCategory;
  expenseCategoryCode?: string | null;
  categoryStatus?: AmexCategoryStatus;
  receiptStatus?: AmexReceiptStatus;
  receiptMissingReason?: string | null;
  businessTripStatus?: AmexBusinessTripStatus;
}

// ─── Extraction ────────────────────────────────────────────────────────────

export interface ExtractionResult {
  transactionDate: string | null;
  merchant: string | null;
  amountMinor: number | null;
  currency: string | null;
  expenseType: ExpenseType | null;
  expenseCategoryCode: string | null;
  businessPurpose: string | null;
  attendeeNames: string[];
  rawText: string;
  provider: string;
  // Qualified-invoice (インボイス制度) extraction. Initial providers may
  // leave these null; the review UI is the source of truth until populated.
  invoiceRegistrationNumber?: string | null;
  taxRate?: string | null;
  taxAmountMinor?: number | null;
  counterpartyName?: string | null;
  qualifiedInvoiceStatus?: QualifiedInvoiceStatus | null;
  // Audit finding B5: set when the MLX consumer's structured-output
  // parser failed to extract JSON (no JSON-looking block, or malformed
  // JSON). Review UI uses this to badge "Structured parse failed — raw
  // text available" instead of silently rendering empty fields.
  structuredParseFailed?: boolean;
  // Extraction provenance from the Mac consumer. Raster uploads report 1;
  // multi-page PDFs report the number of ordered page images sent to MLX.
  sourcePageCount?: number;
}

// ─── Reconciliation ────────────────────────────────────────────────────────

export interface ReconciliationMatch {
  amexLineId: string;
  receiptId: string;
  confidenceScore: number;
  matchReasons: string[];
  /**
   * Set when this match is part of a consolidated-receipt group: N statement
   * lines (same merchant, exact sum) sharing one receipt. Every line in the
   * group carries the same receiptId and the same group size.
   */
  consolidatedGroupSize?: number;
}

// ─── Business trip detection ───────────────────────────────────────────────

export interface BusinessTripCandidate {
  cardholderName: string;
  startDate: string;
  endDate: string;
  primaryLocation: string;
  lineIds: string[];
}

// ─── Export ────────────────────────────────────────────────────────────────

/**
 * A single row in the monthly export CSV. After the 2026-07-08 redesign the
 * export unit is the **statement month**: one row per AMEX statement line
 * (with the matched receipt's fields joined), plus one row per CASH/DIGITAL
 * receipt anchored by transaction_date. A receipt matched to a line appears
 * once — on the line row — never twice.
 *
 * `rowType` distinguishes the two populations. AMEX-line-only fields
 * (lineId, matchStatus, receiptStatus, missingReceiptReason, cardholderName,
 * businessTripStatus) are null on receipt rows; receipt-only fields
 * (receiptId, status, originalR2Key) are null on missing-receipt lines.
 */
export interface ExportRow {
  rowType: "amex_line" | "receipt";
  // AMEX-line identity (null on receipt rows)
  lineId: string | null;
  /** Editing metadata only; never serialized into accountant artifacts. */
  lineRevision?: number;
  /** Original statement CSV row number (amex_statement_lines.raw_csv_line_number).
   *  The join key for the AMEX reconciliation passthrough file; null/absent on
   *  receipt rows and on lines imported before raw_csv_line_number existed.
   *  Optional so existing fixtures/preview constructors stay valid. */
  rawCsvLineNumber?: number | null;
  matchStatus: AmexMatchStatus | null;
  /** AmexReceiptStatus on line rows; null on receipt rows. */
  receiptStatus: AmexReceiptStatus | null;
  missingReceiptReason: string | null;
  cardholderName: string | null;
  businessTripStatus: AmexBusinessTripStatus | null;
  // Receipt identity (null on missing-receipt lines)
  receiptId: string | null;
  receiptRevision?: number | null;
  /** ReceiptStatus on receipt rows and matched-receipt line rows; null otherwise. */
  status: ReceiptStatus | null;
  originalR2Key: string | null;
  // Common accounting fields
  transactionDate: string | null;
  merchant: string | null;
  amountMinor: number | null;
  currency: string;
  expenseType: ExpenseType | null;
  expenseCategoryCode: string | null;
  expenseCategoryJa: string | null;
  expenseCategoryEn: string | null;
  paymentPath: PaymentPath;
  businessPurpose: string | null;
  attendees: string[];
  // Compliance fields (audit A5; 電子帳簿保存法 / インボイス制度). Sourced
  // from the matched receipt on AMEX-line rows; from the receipt itself on
  // CASH/DIGITAL receipt rows; null when no receipt is present.
  invoiceRegistrationNumber: string | null;
  qualifiedInvoiceStatus: QualifiedInvoiceStatus | null;
  taxRate: string | null;
  taxAmountMinor: number | null;
  sourceType: SourceType | null;
  counterpartyName: string | null;
}

// ─── Dashboard alerts ──────────────────────────────────────────────────────

export interface MissingStatementAlert {
  statementMonth: string;
  expectedReadyDate: string;
  dismissed: boolean;
}
