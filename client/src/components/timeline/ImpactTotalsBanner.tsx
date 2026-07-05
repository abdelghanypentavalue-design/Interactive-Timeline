import { useMemo } from 'react';
import type { TimelineEvent, Theme, Language } from '../../types';
import { getLocalizedField } from '../../types';
import ImpactStat from './ImpactStat';
import styles from './ImpactTotalsBanner.module.css';

interface Props {
  events: TimelineEvent[];
  theme: Theme;
  language: Language;
}

export default function ImpactTotalsBanner({ events, theme, language }: Props) {
  const stats = useMemo(
    () =>
      events
        .filter((e) => e.stat_value)
        .map((e) => ({
          id: e.id,
          value: e.stat_value!,
          label:
            getLocalizedField(e, 'stat_label', language) ||
            (language === 'ar' ? 'إنجاز' : 'Impact'),
        })),
    [events, language]
  );

  if (!stats.length) return null;

  return (
    <div
      className={styles.banner}
      style={{
        borderColor: `${theme.accent_color}33`,
        background: `${theme.background_color}ee`,
      }}
      aria-label={language === 'ar' ? 'إجمالي الأثر' : 'Impact totals'}
    >
      <span className={styles.heading} style={{ color: theme.accent_color }}>
        {language === 'ar' ? 'أثر رحلتنا' : 'Our Impact'}
      </span>
      <div className={styles.stats}>
        {stats.map((s) => (
          <ImpactStat
            key={s.id}
            value={s.value}
            label={s.label}
            theme={theme}
            language={language}
          />
        ))}
      </div>
    </div>
  );
}
