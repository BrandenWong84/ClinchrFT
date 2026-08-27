BEGIN;
ALTER TABLE transactions ADD COLUMN sub_category_id TEXT NULL;
CREATE INDEX IF NOT EXISTS idx_transactions_sub_category_id ON transactions(sub_category_id);
COMMIT;
