'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type {
  OverviewData, TopProductsData, RecentActivityData, RevenueChartData,
} from '@/types';
import { StatCard } from '@/components/ui/StatCard';
import { RevenueChart } from '@/components/charts/RevenueChart';
import { FunnelChart } from '@/components/charts/FunnelChart';
import { TopProductsTable } from '@/components/ui/TopProductsTable';
import { ActivityFeed } from '@/components/ui/ActivityFeed';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatCurrency } from '@/lib/utils';
import styles from './dashboard.module.css';

// Refresh dashboard data every 30 seconds
const POLL_INTERVAL = 30_000;

export default function DashboardPage() {
  const router = useRouter();
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [products, setProducts] = useState<TopProductsData | null>(null);
  const [activity, setActivity] = useState<RecentActivityData | null>(null);
  const [chart, setChart] = useState<RevenueChartData | null>(null);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchAll = useCallback(async () => {
    try {
      const [ov, pr, ac, ch] = await Promise.all([
        api.getOverview(),
        api.getTopProducts(),
        api.getRecentActivity(),
        api.getRevenueChart(),
      ]);
      setOverview(ov);
      setProducts(pr);
      setActivity(ac);
      setChart(ch);
      setLastUpdated(new Date());
      setError('');
    } catch (err: any) {
      if (err.message !== 'Unauthorized') {
        setError('Failed to load data. Retrying…');
      }
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('amboras_token');
    if (!token) { router.replace('/login'); return; }
    fetchAll();
    const timer = setInterval(fetchAll, POLL_INTERVAL);
    return () => clearInterval(timer);
  }, [fetchAll, router]);

  function handleLogout() {
    api.logout();
    router.push('/login');
  }

  const loading = !overview;

  return (
    <div className={styles.layout}>
      {/* ── Sidebar ── */}
      <aside className={styles.sidebar}>
        <div className={styles.sidebarLogo}>
          <span className={styles.logoMark}>A</span>
          <span className={styles.logoText}>Amboras</span>
        </div>
        <nav className={styles.nav}>
          <a className={`${styles.navItem} ${styles.navActive}`} href="#">
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            Dashboard
          </a>
        </nav>
        <div className={styles.sidebarFooter}>
          {lastUpdated && (
            <p className={styles.lastUpdated}>
              Updated {lastUpdated.toLocaleTimeString()}
            </p>
          )}
          <button className={styles.logoutBtn} onClick={handleLogout}>
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Sign out
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className={styles.main}>
        <header className={styles.header}>
          <div>
            <h1 className={styles.title}>Analytics</h1>
            <p className={styles.subtitle}>Your store performance at a glance</p>
          </div>
          {error && <div className={styles.errorBadge}>{error}</div>}
        </header>

        {/* ── Revenue KPIs ── */}
        <section className={styles.statsGrid}>
          {loading ? (
            <>
              <Skeleton height={120} />
              <Skeleton height={120} />
              <Skeleton height={120} />
              <Skeleton height={120} />
            </>
          ) : (
            <>
              <StatCard
                label="Revenue Today"
                value={formatCurrency(overview!.revenue.today)}
                accent="green"
                icon="💰"
              />
              <StatCard
                label="Revenue This Week"
                value={formatCurrency(overview!.revenue.this_week)}
                accent="purple"
                icon="📅"
              />
              <StatCard
                label="Revenue This Month"
                value={formatCurrency(overview!.revenue.this_month)}
                accent="accent"
                icon="📈"
              />
              <StatCard
                label="Conversion Rate"
                value={`${overview!.conversion_rate}%`}
                accent="amber"
                icon="🎯"
                sub={`${overview!.events.purchases.toLocaleString()} purchases / ${overview!.events.page_views.toLocaleString()} views`}
              />
            </>
          )}
        </section>

        {/* ── Charts row ── */}
        <section className={styles.chartsRow}>
          <div className={styles.chartCard}>
            <h2 className={styles.cardTitle}>Revenue — Last 30 Days</h2>
            {loading || !chart ? <Skeleton height={220} /> : <RevenueChart data={chart.chart} />}
          </div>
          <div className={styles.chartCard}>
            <h2 className={styles.cardTitle}>Conversion Funnel</h2>
            {loading || !overview ? (
              <Skeleton height={220} />
            ) : (
              <FunnelChart events={overview.events} />
            )}
          </div>
        </section>

        {/* ── Bottom row ── */}
        <section className={styles.bottomRow}>
          <div className={styles.tableCard}>
            <h2 className={styles.cardTitle}>Top Products by Revenue</h2>
            {loading || !products ? (
              <Skeleton height={280} />
            ) : (
              <TopProductsTable products={products.products} />
            )}
          </div>
          <div className={styles.feedCard}>
            <h2 className={styles.cardTitle}>Recent Activity</h2>
            {loading || !activity ? (
              <Skeleton height={280} />
            ) : (
              <ActivityFeed events={activity.events} />
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
