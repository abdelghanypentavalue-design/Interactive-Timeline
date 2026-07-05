import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { TimelineEvent, Theme, Language } from '../../../types';
import { useTimelineStore } from '../../../stores/timelineStore';
import EventCard from '../../EventCard';
import styles from './CorporateLayout.module.css';

interface Props {
  events: TimelineEvent[];
  theme: Theme;
  language: Language;
}

export default function CorporateLayout({ events, theme, language }: Props) {
  const activeIndex = useTimelineStore((s) => s.activeEventIndex);
  const setActiveEvent = useTimelineStore((s) => s.setActiveEvent);
  const isRtl = language === 'ar';

  const goTo = (i: number) => setActiveEvent(Math.max(0, Math.min(i, events.length - 1)));
  const event = events[activeIndex];

  return (
    <div className={styles.container}>
      <div className={styles.sidebar} style={{ borderColor: `${theme.accent_color}22` }}>
        {events.map((e, i) => (
          <button
            key={e.id}
            className={`${styles.sidebarItem} ${i === activeIndex ? styles.active : ''}`}
            style={{
              borderColor: i === activeIndex ? theme.accent_color : 'transparent',
              background: i === activeIndex ? `${theme.accent_color}15` : 'transparent',
            }}
            onClick={() => goTo(i)}
          >
            <span className={styles.year} style={{ color: theme.accent_color }}>{e.year}</span>
            <span className={styles.sidebarTitle}>{language === 'ar' ? e.title_ar || e.title_en : e.title_en}</span>
          </button>
        ))}
      </div>

      <div className={styles.main}>
        <div className={styles.nav}>
          <button onClick={() => goTo(activeIndex - 1)} disabled={activeIndex === 0} className={styles.navBtn}>
            {isRtl ? <ChevronRight size={24} /> : <ChevronLeft size={24} />}
          </button>
          <button onClick={() => goTo(activeIndex + 1)} disabled={activeIndex === events.length - 1} className={styles.navBtn}>
            {isRtl ? <ChevronLeft size={24} /> : <ChevronRight size={24} />}
          </button>
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={event?.id ?? `event-${activeIndex}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={styles.eventContent}
          >
            {event && <EventCard event={event} theme={theme} language={language} layout="corporate" />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
