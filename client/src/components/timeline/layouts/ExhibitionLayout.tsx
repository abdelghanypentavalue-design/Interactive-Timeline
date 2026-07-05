import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { TimelineEvent, Theme, Language } from '../../../types';
import { getLocalizedField } from '../../../types';
import { bestImageUrl, resolveMediaUrl } from '../../../lib/mediaUrl';
import { useTimelineStore } from '../../../stores/timelineStore';
import EventCard from '../../EventCard';
import styles from './ExhibitionLayout.module.css';

interface Props {
  events: TimelineEvent[];
  theme: Theme;
  language: Language;
}

export default function ExhibitionLayout({ events, theme, language }: Props) {
  const activeIndex = useTimelineStore((s) => s.activeEventIndex);
  const setActiveEvent = useTimelineStore((s) => s.setActiveEvent);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  return (
    <div className={styles.container}>
      <div className={styles.gallery}>
        {events.map((event, index) => {
          const isActive = index === activeIndex;
          const isHovered = index === hoveredIndex;
          const title = getLocalizedField(event, 'title', language);
          const image = event.images?.[0]
            ? bestImageUrl(event.images[0])
            : event.cover_image_url
              ? resolveMediaUrl(event.cover_image_url)
              : null;

          return (
            <motion.button
              key={event.id}
              className={`${styles.panel} ${isActive ? styles.activePanel : ''}`}
              style={{
                flex: isActive ? 3 : isHovered ? 1.5 : 1,
                borderColor: isActive ? theme.accent_color : 'transparent',
              }}
              onClick={() => setActiveEvent(index)}
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
              layout
            >
              {image && (
                <img src={image} alt={title} className={styles.panelImage} loading="lazy" />
              )}
              <div className={styles.panelOverlay} style={{ background: `linear-gradient(transparent, ${theme.background_color}ee)` }}>
                <span className={styles.panelYear} style={{ color: theme.accent_color }}>{event.year}</span>
                <h3 className={styles.panelTitle}>{title}</h3>
              </div>
            </motion.button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={events[activeIndex]?.id ?? `event-${activeIndex}`}
          className={styles.detail}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
        >
          {events[activeIndex] && (
            <EventCard event={events[activeIndex]} theme={theme} language={language} layout="exhibition" compact />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
