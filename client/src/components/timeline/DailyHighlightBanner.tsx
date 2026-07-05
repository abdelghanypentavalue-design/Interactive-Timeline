import type { TimelineEvent, Theme, Language } from '../../types';
import { getLocalizedField } from '../../types';
import styles from './DailyHighlightBanner.module.css';

interface Props {
  event: TimelineEvent;
  theme: Theme;
  language: Language;
  onView: () => void;
}

export default function DailyHighlightBanner({ event, theme, language, onView }: Props) {
  const t = (en: string, ar: string) => (language === 'ar' ? ar : en);
  const title = getLocalizedField(event, 'title', language);

  return (
    <div
      className={styles.bar}
      style={{ borderColor: `${theme.accent_color}55`, background: `${theme.accent_color}14` }}
    >
      <span className={styles.label} style={{ color: theme.accent_color }}>
        {t("Today's highlight", 'حدث اليوم')}
      </span>
      <span className={styles.title}>{title}</span>
      <button type="button" className={styles.btn} style={{ background: theme.primary_color }} onClick={onView}>
        {t('View', 'عرض')}
      </button>
    </div>
  );
}
