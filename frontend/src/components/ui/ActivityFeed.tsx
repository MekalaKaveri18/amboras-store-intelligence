import type { ActivityEvent } from '@/types';
import { formatDate, formatCurrency, EVENT_META, PRODUCT_NAMES } from '@/lib/utils';
import styles from './ActivityFeed.module.css';

interface Props { events: ActivityEvent[] }

export function ActivityFeed({ events }: Props) {
  if (!events.length) {
    return <p className={styles.empty}>No recent activity.</p>;
  }

  return (
    <div className={styles.feed}>
      {events.map((ev) => {
        const meta = EVENT_META[ev.event_type] ?? { label: ev.event_type, color: '#888', emoji: '•' };
        const productName = ev.product_id ? (PRODUCT_NAMES[ev.product_id] ?? ev.product_id) : null;

        return (
          <div key={ev.id} className={styles.item}>
            <span className={styles.emoji}>{meta.emoji}</span>
            <div className={styles.content}>
              <div className={styles.top}>
                <span className={styles.type} style={{ color: meta.color }}>{meta.label}</span>
                {ev.amount != null && (
                  <span className={styles.amount}>{formatCurrency(ev.amount)}</span>
                )}
              </div>
              <div className={styles.bottom}>
                {productName && <span className={styles.product}>{productName}</span>}
                <span className={styles.time}>{formatDate(ev.timestamp)}</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
