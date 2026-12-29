-- 0001_v7_nostalgia.up.sql
CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS college_memories (
  id TEXT PRIMARY KEY,
  college_id TEXT NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  batch_year TEXT NOT NULL,
  era TEXT NOT NULL CHECK (era IN ('Orientation', 'Mid-Sems', 'Fest', 'Convocation')),
  body TEXT NOT NULL,
  moderation_status TEXT NOT NULL DEFAULT 'APPROVED' CHECK (moderation_status IN ('APPROVED', 'FLAGGED', 'REMOVED')),
  report_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
