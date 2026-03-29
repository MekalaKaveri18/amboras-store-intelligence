-- =============================================================
-- Amboras Analytics Schema
-- =============================================================

-- Stores (tenants)
CREATE TABLE IF NOT EXISTS stores (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  owner_email TEXT NOT NULL UNIQUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Users (store owners)
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  store_id      TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Events (high-volume write table)
CREATE TABLE IF NOT EXISTS events (
  id         TEXT PRIMARY KEY,
  store_id   TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('page_view','add_to_cart','remove_from_cart','checkout_started','purchase')),
  timestamp  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  product_id TEXT,
  amount     NUMERIC(12, 2),
  currency   TEXT DEFAULT 'USD',
  metadata   JSONB
);

-- Indexes for fast analytics queries
-- Composite index: most queries filter by store_id + timestamp range
CREATE INDEX IF NOT EXISTS idx_events_store_time
  ON events (store_id, timestamp DESC);

-- Index for event type breakdown
CREATE INDEX IF NOT EXISTS idx_events_store_type
  ON events (store_id, event_type);

-- Index for product revenue queries
CREATE INDEX IF NOT EXISTS idx_events_purchase_product
  ON events (store_id, product_id, amount)
  WHERE event_type = 'purchase';

-- =============================================================
-- Pre-aggregation table (updated periodically for fast reads)
-- =============================================================
CREATE TABLE IF NOT EXISTS daily_revenue_cache (
  store_id   TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  date       DATE NOT NULL,
  revenue    NUMERIC(14, 2) NOT NULL DEFAULT 0,
  purchases  INTEGER NOT NULL DEFAULT 0,
  page_views INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (store_id, date)
);

CREATE INDEX IF NOT EXISTS idx_daily_cache_store_date
  ON daily_revenue_cache (store_id, date DESC);
