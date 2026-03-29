import { Injectable, Inject } from '@nestjs/common';
import { Pool } from 'pg';
import { DB } from '../database/database.module';
import { CacheService } from './cache.service';

type QueryParam = string | number | null;

interface OverviewRow {
  revenue_today: string;
  revenue_week: string;
  revenue_month: string;
  total_purchases: string;
  total_page_views: string;
  total_add_to_cart: string;
  total_checkout_started: string;
  total_remove_from_cart: string;
}

interface TopProductRow {
  product_id: string;
  total_orders: number;
  total_revenue: number;
  avg_order_value: number;
}

interface RecentActivityRow {
  id: string;
  event_type: string;
  timestamp: string;
  product_id: string | null;
  amount: number | null;
  currency: string;
}

interface RevenueChartRow {
  date: string;
  revenue: number;
  purchases: number;
}

interface IngestEventPayload {
  event_id: string;
  store_id: string;
  event_type: string;
  timestamp: string;
  data?: {
    product_id?: string;
    amount?: number;
    currency?: string;
  };
}

@Injectable()
export class AnalyticsService {
  constructor(
    @Inject(DB) private readonly db: Pool,
    private readonly cache: CacheService,
  ) {}

  private async query<T>(text: string, params: QueryParam[] = []): Promise<T[]> {
    const client = await this.db.connect();
    try {
      const res = await client.query<T>(text, params);
      return res.rows;
    } finally {
      client.release();
    }
  }

  async getOverview(storeId: string) {
    const cacheKey = `analytics:overview:${storeId}`;
    const cached = await this.cache.get(cacheKey);
    if (cached) return cached;

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
    const daysSinceMonday = (now.getDay() + 6) % 7;
    const startOfWeek = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - daysSinceMonday,
    ).toISOString();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

    const rows = await this.query<OverviewRow>(`
      SELECT
        COALESCE(SUM(amount) FILTER (WHERE timestamp >= $2 AND event_type = 'purchase'), 0) AS revenue_today,
        COALESCE(SUM(amount) FILTER (WHERE timestamp >= $3 AND event_type = 'purchase'), 0) AS revenue_week,
        COALESCE(SUM(amount) FILTER (WHERE timestamp >= $4 AND event_type = 'purchase'), 0) AS revenue_month,
        COUNT(*) FILTER (WHERE event_type = 'purchase')        AS total_purchases,
        COUNT(*) FILTER (WHERE event_type = 'page_view')       AS total_page_views,
        COUNT(*) FILTER (WHERE event_type = 'add_to_cart')     AS total_add_to_cart,
        COUNT(*) FILTER (WHERE event_type = 'checkout_started') AS total_checkout_started,
        COUNT(*) FILTER (WHERE event_type = 'remove_from_cart') AS total_remove_from_cart
      FROM events
      WHERE store_id = $1 AND timestamp >= $4
    `, [storeId, startOfToday, startOfWeek, startOfMonth]);

    const r = rows[0];
    const totalPurchases = parseInt(r.total_purchases, 10);
    const totalPageViews = parseInt(r.total_page_views, 10);
    const totalAddToCart = parseInt(r.total_add_to_cart, 10);
    const totalCheckoutStarted = parseInt(r.total_checkout_started, 10);
    const totalRemoveFromCart = parseInt(r.total_remove_from_cart, 10);

    const conversionRate = totalPageViews > 0
      ? ((totalPurchases / totalPageViews) * 100).toFixed(2)
      : '0.00';

    const result = {
      revenue: {
        today: parseFloat(r.revenue_today),
        this_week: parseFloat(r.revenue_week),
        this_month: parseFloat(r.revenue_month),
      },
      events: {
        page_views: totalPageViews,
        add_to_cart: totalAddToCart,
        checkout_started: totalCheckoutStarted,
        purchases: totalPurchases,
        remove_from_cart: totalRemoveFromCart,
      },
      conversion_rate: parseFloat(conversionRate),
    };

    await this.cache.set(cacheKey, result, 30);
    return result;
  }

  async getTopProducts(storeId: string) {
    const cacheKey = `analytics:top-products:${storeId}`;
    const cached = await this.cache.get(cacheKey);
    if (cached) return cached;

    const rows = await this.query<TopProductRow>(`
      SELECT
        product_id,
        COUNT(*)::int        AS total_orders,
        SUM(amount)::float   AS total_revenue,
        AVG(amount)::float   AS avg_order_value
      FROM events
      WHERE store_id = $1 AND event_type = 'purchase' AND product_id IS NOT NULL
      GROUP BY product_id
      ORDER BY total_revenue DESC
      LIMIT 10
    `, [storeId]);

    const result = { products: rows };
    await this.cache.set(cacheKey, result, 120);
    return result;
  }

  async getRecentActivity(storeId: string) {
    const cacheKey = `analytics:recent:${storeId}`;
    const cached = await this.cache.get(cacheKey);
    if (cached) return cached;

    const rows = await this.query<RecentActivityRow>(`
      SELECT id, event_type, timestamp, product_id, amount, currency
      FROM events
      WHERE store_id = $1
      ORDER BY timestamp DESC
      LIMIT 20
    `, [storeId]);

    const result = { events: rows };
    await this.cache.set(cacheKey, result, 10);
    return result;
  }

  async getRevenueChart(storeId: string) {
    const cacheKey = `analytics:chart:${storeId}`;
    const cached = await this.cache.get(cacheKey);
    if (cached) return cached;

    const rows = await this.query<RevenueChartRow>(`
      SELECT
        DATE(timestamp)      AS date,
        SUM(amount)::float   AS revenue,
        COUNT(*)::int        AS purchases
      FROM events
      WHERE store_id = $1 AND event_type = 'purchase'
        AND timestamp >= NOW() - INTERVAL '30 days'
      GROUP BY DATE(timestamp)
      ORDER BY date ASC
    `, [storeId]);

    const result = { chart: rows };
    await this.cache.set(cacheKey, result, 300);
    return result;
  }

  async ingestEvent(event: IngestEventPayload) {
    await this.query(`
      INSERT INTO events (id, store_id, event_type, timestamp, product_id, amount, currency)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT (id) DO NOTHING
    `, [
      event.event_id, event.store_id, event.event_type, event.timestamp,
      event.data?.product_id ?? null, event.data?.amount ?? null, event.data?.currency ?? 'USD',
    ]);
    await this.cache.del(`analytics:*:${event.store_id}`);
  }
}
