import { Film, X } from 'lucide-react';
import type { Language } from '../../types';
import { useTimelineStore } from '../../stores/timelineStore';
import styles from './CinemaModeToggle.module.css';

interface Props {
  language: Language;
}

export default function CinemaModeToggle({ language }: Props) {
  const isCinemaMode = useTimelineStore((s) => s.isCinemaMode);
  const toggleCinemaMode = useTimelineStore((s) => s.toggleCinemaMode);
  const viewMode = useTimelineStore((s) => s.viewMode);

  if (viewMode !== 'events') return null;

  const t = (en: string, ar: string) => (language === 'ar' ? ar : en);

  return (
    <button
      type="button"
      className={styles.toggle}
      onClick={toggleCinemaMode}
      aria-pressed={isCinemaMode}
      title={isCinemaMode ? t('Exit cinema mode', 'إنهاء وضع السينما') : t('Cinema mode', 'وضع السينما')}
    >
      {isCinemaMode ? <X size={16} /> : <Film size={16} />}
      <span>{isCinemaMode ? t('Exit cinema', 'خروج') : t('Cinema', 'سينما')}</span>
    </button>
  );
}
