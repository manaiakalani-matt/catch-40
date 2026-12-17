CREATE TABLE IF NOT EXISTS scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  score INTEGER NOT NULL,
  two INTEGER NOT NULL,
  res TEXT NOT NULL,
  game_id TEXT NOT NULL UNIQUE,
  device TEXT,
  ip TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_scores_rank ON scores (score DESC, two DESC, created_at);
CREATE INDEX IF NOT EXISTS idx_scores_time ON scores (created_at);
CREATE INDEX IF NOT EXISTS idx_scores_ip ON scores (ip, created_at);
