import styles from './Skeleton.module.css';

export function Skeleton({ height }: { height: number }) {
  return <div className={styles.skeleton} style={{ height }} />;
}
