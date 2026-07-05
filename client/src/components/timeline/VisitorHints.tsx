import { useState } from 'react';
import type { Theme, Language } from '../../types';
import { dismissHints } from '../../lib/timelineEngagement';
import styles from './VisitorHints.module.css';

interface Props {
  slug: string;
  theme: Theme;
  language: Language;
}

export default function VisitorHints({ slug, theme, language }: Props) {
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  const t = (en: string, ar: string) => (language === 'ar' ? ar : en);

  const dismiss = () => {
    dismissHints(slug);
    setVisible(false);
  };

  return (
    <div className={styles.overlay}>
      <div
        className={styles.card}
        style={{
          background: `${theme.background_color}ee`,
          borderColor: `${theme.accent_color}44`,
          color: theme.text_color,
        }}
      >
        <p className={styles.title}>{t('Quick tips', 'نصائح سريعة')}</p>
        <p className={styles.text}>
          {t(
            'Swipe or use arrows to move between events. Tap images to enlarge. Use filters and search above to explore.',
            'اسحب أو استخدم الأسهم للتنقل بين الأحداث. اضغط على الصور للتكبير. استخدم التصفية والبحث أعلاه للاستكشاف.'
          )}
        </p>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.gotIt}
            style={{ borderColor: theme.accent_color, color: theme.accent_color }}
            onClick={dismiss}
          >
            {t('Got it', 'فهمت')}
          </button>
        </div>
      </div>
    </div>
  );
}
