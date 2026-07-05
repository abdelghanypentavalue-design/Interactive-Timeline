import { useMemo, useState } from 'react';
import { CalendarHeart, X } from 'lucide-react';
import type { TimelineEvent, Theme, Language } from '../../types';
import { getLocalizedField } from '../../types';
import { findOnThisDayEvents, onThisDayLabel } from '../../lib/onThisDay';
import { useTimelineStore } from '../../stores/timelineStore';
import styles from './OnThisDayBanner.module.css';

interface Props {
  slug: string;
  events: TimelineEvent[];
  theme: Theme;
  language: Language;
}

export default function OnThisDayBanner({ slug, events, theme, language }: Props) {
  const setActiveEvent = useTimelineStore((s) => s.setActiveEvent);
  const setViewMode = useTimelineStore((s) => s.setViewMode);
  const dismissKey = `on-this-day-dismiss-${slug}-${new Date().toISOString().slice(0, 10)}`;
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem(dismissKey) === '1');

  const matches = useMemo(() => findOnThisDayEvents(events), [events]);
  const [index, setIndex] = useState(0);

  if (!matches.length || dismissed) return null;

  const event = matches[index % matches.length];
  const desc = getLocalizedField(event, 'description', language);

  const goToEvent = () => {
    const idx = events.findIndex((e) => e.id === event.id);
    if (idx >= 0) {
      setViewMode('events');
      setActiveEvent(idx);
    }
    setDismissed(true);
    sessionStorage.setItem(dismissKey, '1');
  };

  return (
    <div
      className={styles.banner}
      style={{
        borderColor: `${theme.accent_color}55`,
        background: `linear-gradient(135deg, ${theme.accent_color}18, ${theme.background_color}f5)`,
        color: theme.text_color,
      }}
    >
      <CalendarHeart size={18} style={{ color: theme.accent_color, flexShrink: 0 }} />
      <div className={styles.body}>
        <strong style={{ color: theme.accent_color }}>{onThisDayLabel(event, language)}</strong>
        {desc && <p>{desc.slice(0, 140)}{desc.length > 140 ? '…' : ''}</p>}
        {matches.length > 1 && (
          <button type="button" className={styles.cycle} onClick={() => setIndex((i) => i + 1)}>
            {language === 'ar' ? 'حدث آخر' : 'Another moment'}
          </button>
        )}
      </div>
      <button type="button" className={styles.viewBtn} style={{ background: theme.primary_color }} onClick={goToEvent}>
        {language === 'ar' ? 'عرض' : 'View'}
      </button>
      <button type="button" className={styles.close} onClick={() => { setDismissed(true); sessionStorage.setItem(dismissKey, '1'); }} aria-label="Dismiss">
        <X size={16} />
      </button>
    </div>
  );
}
