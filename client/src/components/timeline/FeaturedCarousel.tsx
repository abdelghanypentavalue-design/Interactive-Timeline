import { useMemo } from 'react';
import { motion } from 'framer-motion';
import type { ProjectFull, Theme, Language, TimelineEvent } from '../../types';
import { getLocalizedField } from '../../types';
import { bestImageUrl, resolveMediaUrl } from '../../lib/mediaUrl';
import { getFeaturedEvents } from '../../lib/highlightMedia';
import { useTimelineStore } from '../../stores/timelineStore';
import styles from './FeaturedCarousel.module.css';

interface Props {
  project: ProjectFull;
  theme: Theme;
  language: Language;
  events: TimelineEvent[];
}

function eventCover(event: TimelineEvent): string | null {
  if (event.images?.[0]) return bestImageUrl(event.images[0]);
  if (event.cover_image_url) return resolveMediaUrl(event.cover_image_url);
  return null;
}

export default function FeaturedCarousel({ project, theme, language, events }: Props) {
  const setActiveEvent = useTimelineStore((s) => s.setActiveEvent);
  const setViewMode = useTimelineStore((s) => s.setViewMode);
  const featured = useMemo(() => getFeaturedEvents({ ...project, events }), [project, events]);

  if (!featured.length) return null;

  const goToEvent = (eventId: string) => {
    const index = events.findIndex((e) => e.id === eventId);
    if (index >= 0) {
      setViewMode('events');
      setActiveEvent(index);
    }
  };

  return (
    <section className={styles.section}>
      <h2 className={styles.heading} style={{ color: theme.accent_color }}>
        {language === 'ar' ? 'محطات أخرى' : 'More highlights'}
      </h2>
      <div className={styles.track}>
        {featured.map((event) => {
          const title = getLocalizedField(event, 'title', language);
          const cover = eventCover(event);
          return (
            <motion.button
              key={event.id}
              type="button"
              className={styles.card}
              style={{ borderColor: `${theme.accent_color}44` }}
              onClick={() => goToEvent(event.id)}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.98 }}
            >
              {cover ? (
                <img src={cover} alt={title} loading="lazy" />
              ) : (
                <div className={styles.placeholder} style={{ background: `${event.event_color}33` }} />
              )}
              <div className={styles.cardBody}>
                {event.year && (
                  <span className={styles.year} style={{ color: theme.accent_color }}>{event.year}</span>
                )}
                <span className={styles.title}>{title}</span>
              </div>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
