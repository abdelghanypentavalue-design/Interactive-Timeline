import styles from './UploadProgressBar.module.css';

interface Props {
  percent: number;
  label?: string;
}

export default function UploadProgressBar({ percent, label = 'Uploading…' }: Props) {
  return (
    <div className={styles.wrap} role="status" aria-live="polite">
      <div className={styles.header}>
        <span>{label}</span>
        <span>{percent}%</span>
      </div>
      <div className={styles.track}>
        <div className={styles.fill} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
