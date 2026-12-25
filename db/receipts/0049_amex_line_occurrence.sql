-- 0049_amex_line_occurrence.sql
--
-- A statement can carry two genuinely identical charges (same date, merchant,
-- amount, cardholder — e.g. an outbound and a return ticket). The no-reference
-- line identity (lib/receipts/db.ts amexLineDedupKey) and uniq_amex_line_null_ref
-- (0011) both ended at cardholder_name, so the second charge hit the first
-- one's unique index and the import's ON CONFLICT DO UPDATE overwrote it: the
-- import reported success while one line fewer than the statement was stored,
-- and nothing compared the stored lines with the statement afterwards.
--
-- `occurrence` extends that identity: 1 for the first row of an identity in
-- CSV order, 2 for the second, and so on (withOccurrences in db.ts). The
-- reference identity (statement_month, amex_reference, cardholder_name) is
-- unchanged; referenced rows always carry occurrence 1.
--
-- Existing rows are NOT updated: every stored row keeps the default 1 (sealed
-- months reject line updates anyway). A month that already lost a copy heals
-- when the same CSV is re-imported — copy 1 keeps the stored row's id and
-- reconciliation state, copy 2 is inserted as a new unmatched line.
--
-- DEPLOY ORDER: migration first, then the Worker built with withOccurrences, in
-- the same release. A Worker OLDER than this migration cannot import AMEX CSVs:
-- its ON CONFLICT target (statement_month, transaction_date, amount_minor,
-- merchant, cardholder_name) no longer matches any unique index, so SQLite
-- rejects the statement ("ON CONFLICT clause does not match any PRIMARY KEY or
-- UNIQUE constraint") and the import fails loudly instead of silently
-- collapsing lines. If imports fail that way, roll FORWARD (deploy the new
-- Worker), never back — and because the failed import's artifact never earns
-- 'parsed', the same file re-uploaded afterwards heals it.

ALTER TABLE amex_statement_lines
  ADD COLUMN occurrence INTEGER NOT NULL DEFAULT 1
  CHECK (occurrence >= 1);

DROP INDEX uniq_amex_line_null_ref;

CREATE UNIQUE INDEX uniq_amex_line_null_ref
  ON amex_statement_lines(statement_month, transaction_date, amount_minor, merchant, cardholder_name, occurrence)
  WHERE amex_reference IS NULL;
