import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ProjectFull, Theme, Language } from '../../types';
import { collectHighlightMedia } from '../../lib/highlightMedia';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import { useTimelineStore } from '../../stores/timelineStore';
import styles from './HighlightsReel.module.css';

interface Props {
  project: ProjectFull;
  theme: Theme;
  language: Language;
}

export default function HighlightsReel({ project, theme, language }: Props) {
  const openMediaViewer = useTimelineStore((s) => s.openMediaViewer);
  const items = useMemo(() => collectHighlightMedia(project), [project]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % items.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [items.length]);

  if (!items.length) return null;

  const current = items[index];

  return (
    <section className={styles.section}>
      <h2 className={styles.heading} style={{ color: theme.accent_color }}>
        {language === 'ar' ? 'معرض الأعمال' : 'Work Highlights'}
      </h2>
      <button
        type="button"
        className={styles.reel}
        onClick={() =>
          openMediaViewer(
            items.map((item) => ({ url: item.url, type: item.type, alt: item.alt })),
            index
          )
        }
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={`${index}-${current.url}`}
            className={styles.slide}
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
          >
            {current.type === 'image' ? (
              <img src={resolveMediaUrl(current.url)} alt={current.alt} />
            ) : (
              <video src={resolveMediaUrl(current.url)} muted playsInline autoPlay loop />
            )}
          </motion.div>
        </AnimatePresence>
        <div className={styles.caption}>
          <span>{current.alt}</span>
          {items.length > 1 && (
            <span className={styles.counter}>
              {index + 1} / {items.length}
            </span>
          )}
        </div>
      </button>
      {items.length > 1 && (
        <div className={styles.dots}>
          {items.map((_, i) => (
            <button
              key={i}
              type="button"
              className={i === index ? styles.activeDot : ''}
              style={i === index ? { background: theme.accent_color } : {}}
              onClick={() => setIndex(i)}
              aria-label={`Slide ${i + 1}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
