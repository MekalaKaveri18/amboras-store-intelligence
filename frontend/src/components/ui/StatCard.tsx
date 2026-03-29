import styles from './StatCard.module.css';

interface Props {
  label: string;
  value: string;
  accent: 'green' | 'purple' | 'accent' | 'amber';
  icon: string;
  sub?: string;
}

export function StatCard({ label, value, accent, icon, sub }: Props) {
  return (
    <div className={`${styles.card} ${styles[accent]}`}>
      <div className={styles.top}>
        <span className={styles.icon}>{icon}</span>
        <span className={styles.label}>{label}</span>
      </div>
      <p className={styles.value}>{value}</p>
      {sub && <p className={styles.sub}>{sub}</p>}
    </div>
  );
}
