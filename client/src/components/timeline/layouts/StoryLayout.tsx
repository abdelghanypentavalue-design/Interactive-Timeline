import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { TimelineEvent, Theme, Language } from '../../../types';
import { getLocalizedField } from '../../../types';
import { useTimelineStore } from '../../../stores/timelineStore';
import EventCard from '../../EventCard';
import styles from './StoryLayout.module.css';

interface Props {
  events: TimelineEvent[];
  theme: Theme;
  language: Language;
}

export default function StoryLayout({ events, theme, language }: Props) {
  const activeIndex = useTimelineStore((s) => s.activeEventIndex);
  const setActiveEvent = useTimelineStore((s) => s.setActiveEvent);
  const [direction, setDirection] = useState(1);

  const goTo = (index: number) => {
    setDirection(index > activeIndex ? 1 : -1);
    setActiveEvent(index);
  };

  const event = events[activeIndex];
  const progress = ((activeIndex + 1) / events.length) * 100;

  return (
    <div className={styles.container}>
      <div className={styles.progressBar}>
        <div className={styles.progressTrack} style={{ background: `${theme.accent_color}22` }}>
          <motion.div
            className={styles.progressFill}
            style={{ background: theme.accent_color }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
        <span className={styles.progressText}>
          {language === 'ar' ? `الفصل ${activeIndex + 1}` : `Chapter ${activeIndex + 1}`} — {event?.year}
        </span>
      </div>

      <div className={styles.storyContent}>
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={event?.id ?? `event-${activeIndex}`}
            custom={direction}
            initial={{ opacity: 0, x: direction * 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -60 }}
            transition={{ duration: 0.5 }}
            className={styles.chapter}
          >
            {event && (
              <>
                <div className={styles.chapterHeader}>
                  <span className={styles.chapterNum} style={{ color: theme.accent_color }}>
                    {String(activeIndex + 1).padStart(2, '0')}
                  </span>
                  <h2 className={styles.chapterTitle}>
                    {getLocalizedField(event, 'title', language)}
                  </h2>
                </div>
                <EventCard event={event} theme={theme} language={language} layout="story" />
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className={styles.chapters}>
        {events.map((e, i) => (
          <button
            key={e.id}
            className={`${styles.chapterDot} ${i === activeIndex ? styles.activeDot : ''} ${i < activeIndex ? styles.completedDot : ''}`}
            style={{
              background: i <= activeIndex ? theme.accent_color : `${theme.accent_color}33`,
            }}
            onClick={() => goTo(i)}
            aria-label={`Chapter ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
