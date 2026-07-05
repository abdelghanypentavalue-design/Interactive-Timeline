import styles from './SkipIntroButton.module.css';

interface Props {
  onSkip: () => void;
  label: string;
}

export default function SkipIntroButton({ onSkip, label }: Props) {
  return (
    <button type="button" className={styles.skip} onClick={onSkip}>
      {label}
    </button>
  );
}
