-- 2026-12-restore-identical-amex-charge.sql
--
-- One-off incident repair, December 2026 statement. The CSV holds two identical
-- charges (lines 11 and 12). Before migration 0049 the import kept only line 12.
-- This restores line 11 from its identical sibling. It is not a recurring step:
-- 0049 and the stored-total check prevent a repeat.
--
-- Requires 0049 and the matching Worker to be live. Run once, after approval:
--   npx wrangler d1 execute RECEIPTS_DB --remote --file db/receipts/scripts/2026-12-restore-identical-amex-charge.sql
--
-- Every precondition is in the WHERE clause: exact sibling and statement file,
-- the month short by exactly one line of exactly this amount, and not signed
-- off. If any fails, or on a second run, both statements write nothing.
-- The restored line starts unmatched, like any newly imported line.

INSERT INTO amex_statement_lines (
  id, statement_month, transaction_date, posting_date, merchant, amount_minor,
  currency, amex_reference, match_status, receipt_status, raw_json,
  statement_artifact_id, cardholder_name, cardholder_flag, payment_type,
  prepayment_flag, memo, foreign_amount_minor, foreign_currency,
  foreign_exchange_rate, memo_currency_parse_status, raw_csv_line_number,
  source_file_sha256, occurrence, imported_at, created_at
)
SELECT
  'b0c7c1de-2612-4b11-9a11-000000000011', l.statement_month, l.transaction_date,
  l.posting_date, l.merchant, l.amount_minor, l.currency, l.amex_reference,
  'unmatched', 'missing_receipt', json_set(l.raw_json, '$.lineNumber', 11),
  l.statement_artifact_id, l.cardholder_name, l.cardholder_flag, l.payment_type,
  l.prepayment_flag, l.memo, l.foreign_amount_minor, l.foreign_currency,
  l.foreign_exchange_rate, l.memo_currency_parse_status, 11,
  l.source_file_sha256, 2,
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
FROM amex_statement_lines l
JOIN amex_statement_artifacts a ON a.id = l.statement_artifact_id
WHERE l.id = 'd49614f7-88bb-4d2e-9b97-7f53ccd1dd7e'
  AND l.statement_month = '2026-12'
  AND l.raw_csv_line_number = 12
  AND l.occurrence = 1
  AND a.id = '6d487f25-5770-4c47-84fd-03f8374f662e'
  AND a.import_status = 'parsed'
  AND a.sha256_hash = 'b742f0672ebb85d094d096f006b437cf0bf83e4a8af56dd83fd27be840343815'
  AND a.transaction_count =
      (SELECT COUNT(*) + 1 FROM amex_statement_lines WHERE statement_month = '2026-12')
  AND a.statement_total_amount_cents =
      (SELECT SUM(amount_minor) FROM amex_statement_lines WHERE statement_month = '2026-12') + l.amount_minor
  AND NOT EXISTS (SELECT 1 FROM amex_reconciliations
                  WHERE statement_month = '2026-12' AND status = 'finalized');

INSERT INTO receipt_audit_log
  (id, actor, action, object_type, object_id, old_value_json, new_value_json, created_at)
SELECT lower(hex(randomblob(16))), '2026-12-restore-identical-amex-charge.sql',
  'amex.imported', 'amex_import', '2026-12', NULL,
  json_object('inserted', 1, 'updated', 0, 'unchanged', 26,
    'reason', 'Incident repair: restore CSV line 11, an identical charge dropped by the pre-0049 import key',
    'lineId', 'b0c7c1de-2612-4b11-9a11-000000000011'),
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE EXISTS (SELECT 1 FROM amex_statement_lines
              WHERE id = 'b0c7c1de-2612-4b11-9a11-000000000011')
  AND NOT EXISTS (SELECT 1 FROM receipt_audit_log
                  WHERE actor = '2026-12-restore-identical-amex-charge.sql');
