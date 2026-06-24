import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { TimelineEvent, Theme, Language } from '../../../types';
import { useTimelineStore } from '../../../stores/timelineStore';
import EventCard from '../../EventCard';
import styles from './HorizontalLayout.module.css';

interface Props {
  events: TimelineEvent[];
  theme: Theme;
  language: Language;
}

export default function HorizontalLayout({ events, theme, language }: Props) {
  const activeIndex = useTimelineStore((s) => s.activeEventIndex);
  const setActiveEvent = useTimelineStore((s) => s.setActiveEvent);
  const markInteraction = useTimelineStore((s) => s.markInteraction);
  const isRtl = language === 'ar';

  const goTo = (index: number) => {
    markInteraction();
    setActiveEvent(Math.max(0, Math.min(index, events.length - 1)));
  };

  if (!events.length) {
    return <div className={styles.empty}>No timeline events</div>;
  }

  const event = events[activeIndex];

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <button
          className={styles.navBtn}
          onClick={() => goTo(activeIndex - 1)}
          disabled={activeIndex === 0}
          style={{ color: theme.text_color }}
          aria-label={language === 'ar' ? 'الحدث السابق' : 'Previous event'}
        >
          {isRtl ? <ChevronRight size={28} /> : <ChevronLeft size={28} />}
        </button>

        <AnimatePresence mode="wait">
          <motion.div
            key={event.id}
            className={styles.eventPanel}
            initial={{ opacity: 0, x: isRtl ? -40 : 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: isRtl ? 40 : -40 }}
            transition={{ duration: 0.4 }}
          >
            <EventCard event={event} theme={theme} language={language} layout="horizontal" />
          </motion.div>
        </AnimatePresence>

        <button
          className={styles.navBtn}
          onClick={() => goTo(activeIndex + 1)}
          disabled={activeIndex === events.length - 1}
          style={{ color: theme.text_color }}
          aria-label={language === 'ar' ? 'الحدث التالي' : 'Next event'}
        >
          {isRtl ? <ChevronLeft size={28} /> : <ChevronRight size={28} />}
        </button>
      </div>

      <div className={styles.counter}>
        {activeIndex + 1} / {events.length}
      </div>

      {events.length > 1 && (
        <div className={styles.timeline}>
          <p className={styles.timelineLabel} style={{ color: theme.accent_color }}>
            {language === 'ar' ? 'تصفح الخط الزمني' : 'Browse timeline'}
          </p>
          <div className={styles.track} style={{ background: `${theme.accent_color}33` }}>
            {events.map((e, i) => (
              <button
                key={e.id}
                className={`${styles.dot} ${i === activeIndex ? styles.activeDot : ''}`}
                style={{
                  background: i === activeIndex ? theme.accent_color : `${theme.accent_color}66`,
                  left: `${(i / Math.max(events.length - 1, 1)) * 100}%`,
                }}
                onClick={() => goTo(i)}
                aria-label={e.year ? String(e.year) : `Event ${i + 1}`}
              >
                <span className={styles.dotYear}>{e.year}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
