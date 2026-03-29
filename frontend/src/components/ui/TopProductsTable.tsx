import type { Product } from '@/types';
import { formatCurrency, PRODUCT_NAMES } from '@/lib/utils';
import styles from './TopProductsTable.module.css';

interface Props { products: Product[] }

export function TopProductsTable({ products }: Props) {
  if (!products.length) {
    return <p className={styles.empty}>No purchase data yet.</p>;
  }

  const maxRevenue = products[0].total_revenue;

  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th className={styles.th}>#</th>
            <th className={styles.th}>Product</th>
            <th className={styles.th} style={{ textAlign: 'right' }}>Orders</th>
            <th className={styles.th} style={{ textAlign: 'right' }}>Avg. Order</th>
            <th className={styles.th} style={{ textAlign: 'right' }}>Revenue</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p, i) => {
            const name = PRODUCT_NAMES[p.product_id] ?? p.product_id;
            const pct = (p.total_revenue / maxRevenue) * 100;
            return (
              <tr key={p.product_id} className={styles.row}>
                <td className={`${styles.td} ${styles.rank}`}>{i + 1}</td>
                <td className={styles.td}>
                  <div className={styles.nameCell}>
                    <span className={styles.name}>{name}</span>
                    <div className={styles.barTrack}>
                      <div className={styles.bar} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </td>
                <td className={`${styles.td} ${styles.num}`}>{p.total_orders.toLocaleString()}</td>
                <td className={`${styles.td} ${styles.num}`}>{formatCurrency(p.avg_order_value)}</td>
                <td className={`${styles.td} ${styles.num} ${styles.revenue}`}>{formatCurrency(p.total_revenue)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
