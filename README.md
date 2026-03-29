# Store Analytics Dashboard

A real-time analytics dashboard for eCommerce store owners, built with NestJS, Next.js, and PostgreSQL.

**Demo login:** `demo@amboras.com` / `demo1234`

---

## Setup Instructions

### Prerequisites

- Node.js 18+
- npm
- Docker (for PostgreSQL and Redis)

### 1. Clone and install

```bash
git clone <your-repo-url>
cd amboras

# Install backend deps
cd backend && npm install && cd ..

# Install frontend deps
cd frontend && npm install && cd ..
```

### 2. Start the database

```bash
# From the repo root
docker compose up -d

# Wait ~10 seconds for Postgres to initialize, then verify:
docker compose ps   # both services should show "healthy"
```

### 3. Seed demo data

```bash
cd backend
cp ../.env.example .env   # already configured for Docker defaults
npm run seed
# → Inserts ~5,000 events across 30 days + demo user
```

### 4. Start the backend

```bash
# From backend/
npm run start:dev
# Running on http://localhost:3003
```

### 5. Start the frontend

```bash
# From frontend/
cp ../.env.example .env.local   # or just create with NEXT_PUBLIC_API_URL=http://localhost:3003
npm run dev
# Running on http://localhost:3001
```

### 6. Open the dashboard

Navigate to [http://localhost:3001](http://localhost:3001) and sign in with the demo credentials.

---

## Architecture Decisions

### Data Aggregation Strategy

**Decision:** On-demand aggregation with Redis caching (not pre-computed materialized views).

**Why:** For this scale (~5k–100k events), a well-indexed PostgreSQL query with conditional aggregation runs in under 20ms. Pre-aggregating into a summary table adds write complexity (triggers or scheduled jobs) and staleness risk with minimal gain at this scale.

The core insight is that the `overview` query uses a **single-pass conditional aggregation**:

```sql
SELECT
  SUM(amount) FILTER (WHERE timestamp >= $today AND event_type = 'purchase') AS revenue_today,
  SUM(amount) FILTER (WHERE timestamp >= $week  AND event_type = 'purchase') AS revenue_week,
  ...
FROM events
WHERE store_id = $id AND timestamp >= $month_start
```

One Postgres scan covers all three time windows simultaneously. This avoids three separate round-trips and keeps latency predictable.

**Trade-offs:**
- ✅ Simple — no background jobs or triggers
- ✅ Always fresh data (within cache TTL)
- ❌ At 100M+ events, this query becomes expensive; would need pre-aggregation then
- ❌ Cache invalidation on ingestion adds a tiny overhead per write

---

### Indexes

Three targeted indexes cover every analytics query:

| Index | Columns | Purpose |
|---|---|---|
| `idx_events_store_time` | `(store_id, timestamp DESC)` | Overview + recent activity — all time-range queries |
| `idx_events_store_type` | `(store_id, event_type)` | Event type breakdown |
| `idx_events_purchase_product` | `(store_id, product_id, amount) WHERE event_type = 'purchase'` | Top products — **partial index**, scans only purchase rows |

The partial index on purchases is the key optimization: it's 4–5× smaller than a full-column index because it excludes page views (which make up ~60% of all events).

---

### Caching Strategy

**Decision:** Redis cache with tiered TTLs, failing gracefully to direct DB queries if Redis is unavailable.

| Endpoint | TTL | Reasoning |
|---|---|---|
| `/overview` | 30s | Today's metrics should feel near-real-time |
| `/top-products` | 2 min | Revenue rankings change slowly |
| `/revenue-chart` | 5 min | Historical data; expensive query, changes rarely |
| `/recent-activity` | 10s | Needs to feel live |

**Graceful degradation:** Redis is optional. If it's not running, `CacheService` silently no-ops and every request hits Postgres directly. This made local development much simpler without compromising production behavior.

**Trade-offs:**
- ✅ Sub-millisecond cache reads
- ✅ No hard Redis dependency
- ❌ Data can be up to TTL seconds stale
- ❌ Cache invalidation on event ingestion requires a `DEL` call per write

---

### Real-time vs. Batch Processing

**Decision:** Polling (30s interval) on the frontend, rather than WebSockets or SSE.

**Why:** The analytics data doesn't change fast enough to need true push — refreshing every 30 seconds is indistinguishable from "real-time" for revenue dashboards. WebSockets add infrastructure complexity (sticky sessions, connection management, scaling) that isn't justified for a store owner checking daily performance.

For the **recent activity feed**, the 10-second cache TTL means new events appear within 10s of occurring, which feels responsive enough.

**Trade-offs:**
- ✅ Stateless — scales horizontally with zero extra infrastructure
- ✅ Works through any proxy/CDN/load balancer
- ❌ Not truly real-time (10–30s lag depending on endpoint)
- ❌ Polling wastes requests when nothing has changed (could use ETags/If-Modified-Since to fix this)

---

### Multi-Tenant Security

**Decision:** Store ID is extracted from the JWT payload, never from the request URL or body.

This means even if a user crafts a request with another store's ID, they only see their own data — the controller ignores `store_id` from the request entirely:

```typescript
@Get('overview')
getOverview(@Request() req: any) {
  return this.analyticsService.getOverview(req.user.storeId); // from JWT, not req.body
}
```

**Trade-offs:**
- ✅ Users cannot query other stores' data by any means
- ✅ Simple — no RBAC system needed for this scope
- ❌ If a user's store changes (edge case), the JWT needs to be re-issued

---

### Frontend Data Fetching

**Decision:** `useEffect` + `Promise.all` with a `setInterval` for polling, rather than SWR/React Query.

**Why:** For a take-home assignment, avoiding a data-fetching library keeps the dependency surface small and the logic explicit and readable. The polling pattern is straightforward to understand and explain in a walkthrough.

**Trade-offs:**
- ✅ No extra dependency, code is obvious
- ✅ All four endpoints fetched in parallel (`Promise.all`) → one round-trip latency
- ❌ No automatic retry/deduplication (React Query handles this better)
- ❌ No stale-while-revalidate pattern — blank skeleton on first load instead of showing stale data

---

### Performance Optimizations

1. **Single-pass SQL** — one query for all revenue windows avoids N+1
2. **Partial index** on purchases — only indexes the ~15% of events that are purchases
3. **Connection pooling** — Postgres client configured with `max: 20` connections
4. **Parallel API calls** — `Promise.all([overview, products, activity, chart])` on the frontend
5. **Tiered cache TTLs** — hot data (recent activity) cached for 10s; cold data (charts) cached for 5 min
6. **LIMIT clauses** — `LIMIT 10` on top products, `LIMIT 20` on recent activity prevents over-fetching

---

## Known Limitations

- **No real event ingestion pipeline** — the `POST /events` endpoint writes directly to Postgres, which would become a bottleneck at 10k events/min. Production would use a write-ahead queue (Kafka, SQS) with batch inserts.
- **No pre-aggregation for historical data** — queries scan the full month's events. At 100M+ rows, this needs a `daily_revenue_cache` table (schema included but not populated).
- **Polling is not truly real-time** — events appear with up to 30-second lag on the main KPIs.
- **Single store per user** — the data model supports multi-tenancy but the UI doesn't support switching stores.
- **No date range filtering** — all metrics are hardcoded to today/week/month windows.
- **No test coverage** — skipped to stay within the time budget.

---

## What I'd Improve With More Time

1. **Write queue** — replace direct Postgres writes with a Redis list or Kafka topic, batch-insert every second. This handles the 10k events/min requirement properly.
2. **Materialized views / pre-aggregation** — populate `daily_revenue_cache` via a cron job; the overview query then reads from the cache table instead of scanning raw events.
3. **WebSocket / SSE for live feed** — the recent activity feed is the one place where true push would feel noticeably better than polling.
4. **Date range picker** — let store owners compare any two periods.
5. **Tests** — unit tests for the aggregation SQL logic, integration tests for the API endpoints with a test database.
6. **ETags on polling** — add `If-None-Match` support so unchanged responses return `304 Not Modified` and the browser skips re-rendering.

---

## Time Spent

Approximately **3.5 hours**:
- 30 min — architecture planning, schema design, index strategy
- 1.5 hrs — backend (NestJS modules, SQL, seed script)
- 1 hr — frontend (dashboard layout, components, charts)
- 30 min — README, cleanup, testing end-to-end locally

---

## Video Walkthrough
I couldn't record 15 min long vedio at a stretch in loom 
So I am doing it in 3 vedios 
Link to Loom recordings:
---
[1 Demo: https://www.loom.com/share/ec91855b40ca49d7bcf9d165485e19f6 ]
---
[2 Code Walkthrough : https://www.loom.com/share/c162df43b19b49a1a68bd456ae98fe0f ]
---
[3 Reflection: https://www.loom.com/share/fcccc1b33bc34083b2e16b0d188b95ea ]
---
