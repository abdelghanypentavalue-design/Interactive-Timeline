import { motion } from 'framer-motion';
import type { TimelineEvent, Theme, Language } from '../../../types';
import { getLocalizedField } from '../../../types';
import { useTimelineStore } from '../../../stores/timelineStore';
import EventCard from '../../EventCard';
import styles from './MuseumLayout.module.css';

interface Props {
  events: TimelineEvent[];
  theme: Theme;
  language: Language;
}

export default function MuseumLayout({ events, theme, language }: Props) {
  const activeIndex = useTimelineStore((s) => s.activeEventIndex);
  const setActiveEvent = useTimelineStore((s) => s.setActiveEvent);
  const event = events[activeIndex];

  return (
    <div className={styles.container}>
      <div className={styles.artifact}>
        <motion.div
          key={event?.id ?? `event-${activeIndex}`}
          className={styles.display}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
        >
          {event && <EventCard event={event} theme={theme} language={language} layout="museum" />}
        </motion.div>
      </div>

      <div className={styles.plaque}>
        <div className={styles.plaqueInner} style={{ borderColor: `${theme.accent_color}44` }}>
          {events.map((e, i) => (
            <button
              key={e.id}
              className={`${styles.plaqueItem} ${i === activeIndex ? styles.activePlaque : ''}`}
              onClick={() => setActiveEvent(i)}
            >
              <span className={styles.plaqueYear} style={{ color: theme.accent_color }}>{e.year}</span>
              <span className={styles.plaqueTitle}>
                {getLocalizedField(e, 'title', language)}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
