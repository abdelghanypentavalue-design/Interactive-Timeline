import { useRef } from 'react';
import { motion } from 'framer-motion';
import type { TimelineEvent, Theme, Language } from '../../../types';
import { useTimelineStore } from '../../../stores/timelineStore';
import EventCard from '../../EventCard';
import styles from './VerticalLayout.module.css';

interface Props {
  events: TimelineEvent[];
  theme: Theme;
  language: Language;
}

export default function VerticalLayout({ events, theme, language }: Props) {
  const activeIndex = useTimelineStore((s) => s.activeEventIndex);
  const setActiveEvent = useTimelineStore((s) => s.setActiveEvent);
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <div className={styles.container} ref={scrollRef}>
      <div className={styles.line} style={{ background: `${theme.accent_color}44` }} />
      {events.map((event, index) => (
        <motion.div
          key={event.id}
          className={`${styles.item} ${index % 2 === 0 ? styles.left : styles.right}`}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-50px' }}
          transition={{ duration: 0.5, delay: index * 0.05 }}
          onClick={() => setActiveEvent(index)}
        >
          <div
            className={`${styles.node} ${index === activeIndex ? styles.activeNode : ''}`}
            style={{ background: index === activeIndex ? theme.accent_color : theme.secondary_color }}
          >
            <span>{event.year}</span>
          </div>
          <div className={`${styles.card} ${index === activeIndex ? styles.activeCard : ''}`}>
            <EventCard event={event} theme={theme} language={language} layout="vertical" compact />
          </div>
        </motion.div>
      ))}
    </div>
  );
}
