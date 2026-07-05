import styles from './PreviewWatermark.module.css';

export default function PreviewWatermark() {
  return <div className={styles.watermark} aria-hidden>Preview — Not Published</div>;
}
