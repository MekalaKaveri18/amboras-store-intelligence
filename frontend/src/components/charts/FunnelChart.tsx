'use client';
import type { OverviewData } from '@/types';
import styles from './FunnelChart.module.css';

interface Props {
  events: OverviewData['events'];
}

const FUNNEL_STEPS = [
  { key: 'page_views',        label: 'Page Views',        color: '#6366f1' },
  { key: 'add_to_cart',       label: 'Add to Cart',       color: '#f59e0b' },
  { key: 'checkout_started',  label: 'Checkout Started',  color: '#8b5cf6' },
  { key: 'purchases',         label: 'Purchases',         color: '#10b981' },
] as const;

export function FunnelChart({ events }: Props) {
  const top = events.page_views || 1;

  return (
    <div className={styles.funnel}>
      {FUNNEL_STEPS.map((step, i) => {
        const count = events[step.key as keyof typeof events];
        const pct = Math.min((count / top) * 100, 100);
        const prevCount = i === 0 ? top : events[FUNNEL_STEPS[i - 1].key as keyof typeof events] || 1;
        const dropPct = i > 0 ? (((prevCount - count) / prevCount) * 100).toFixed(0) : null;

        return (
          <div key={step.key} className={styles.step}>
            <div className={styles.meta}>
              <span className={styles.stepLabel}>{step.label}</span>
              <span className={styles.stepCount} style={{ color: step.color }}>
                {count.toLocaleString()}
              </span>
            </div>
            <div className={styles.track}>
              <div
                className={styles.fill}
                style={{ width: `${pct}%`, background: step.color }}
              />
            </div>
            {dropPct !== null && (
              <div className={styles.drop}>↓ {dropPct}% drop-off</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
