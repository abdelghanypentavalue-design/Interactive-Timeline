import styles from './LoadingSpinner.module.css';

interface Props {
  fullScreen?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export default function LoadingSpinner({ fullScreen, size = 'md' }: Props) {
  return (
    <div className={`${styles.spinner} ${fullScreen ? styles.fullScreen : ''}`}>
      <div className={`${styles.ring} ${styles[size]}`} />
    </div>
  );
}
