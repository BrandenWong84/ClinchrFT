-- Create subcategories table
BEGIN;
CREATE TABLE IF NOT EXISTS subcategories (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL
);
CREATE INDEX IF NOT EXISTS idx_subcategories_category_id ON subcategories(category_id);
COMMIT;
