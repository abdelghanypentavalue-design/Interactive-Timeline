import { useMemo } from 'react';
import { motion } from 'framer-motion';
import type { ProjectFull, Theme, Language } from '../../types';
import { collectHighlightMedia } from '../../lib/highlightMedia';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import { useTimelineStore } from '../../stores/timelineStore';
import styles from './PhotoMosaicWall.module.css';

interface Props {
  project: ProjectFull;
  theme: Theme;
  language: Language;
}

/** Organic offsets — varied sizes & positions, not a strict grid */
function tileStyle(index: number) {
  const sizes = ['large', 'medium', 'small', 'wide'] as const;
  const size = sizes[index % sizes.length];
  const drift = (index % 5) - 2;
  return { size, drift };
}

export default function PhotoMosaicWall({ project, theme, language }: Props) {
  const openMediaViewer = useTimelineStore((s) => s.openMediaViewer);
  const items = useMemo(() => collectHighlightMedia(project), [project]);

  if (!items.length) return null;

  const heading = language === 'ar' ? 'معرض الصور' : 'Photo Gallery';

  return (
    <section className={styles.section} aria-label={heading}>
      <motion.h2
        className={styles.heading}
        style={{ color: theme.accent_color }}
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {heading}
        <span className={styles.count}>{items.length}</span>
      </motion.h2>

      <div className={styles.mosaic}>
        {items.map((item, i) => {
          const { size, drift } = tileStyle(i);
          const floatDuration = 4 + (i % 4);
          const floatDelay = (i % 7) * 0.35;

          return (
            <motion.button
              key={`${item.url}-${i}`}
              type="button"
              className={`${styles.tile} ${styles[size]}`}
              style={{
                borderColor: `${theme.accent_color}33`,
                marginTop: drift * 6,
              }}
              initial={{ opacity: 0, scale: 0.85, rotate: (i % 3) - 1 }}
              animate={{
                opacity: 1,
                scale: 1,
                rotate: (i % 3) - 1,
                y: [0, -6 - (i % 3) * 2, 0],
              }}
              transition={{
                opacity: { duration: 0.45, delay: i * 0.06 },
                scale: { duration: 0.45, delay: i * 0.06 },
                y: {
                  duration: floatDuration,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: floatDelay,
                },
              }}
              whileHover={{ scale: 1.04, zIndex: 5 }}
              onClick={() =>
                openMediaViewer(
                  items.map((m) => ({ url: m.url, type: m.type, alt: m.alt })),
                  i
                )
              }
            >
              {item.type === 'image' ? (
                <img
                  src={resolveMediaUrl(item.url)}
                  alt={item.alt}
                  loading="lazy"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              ) : (
                <div className={styles.videoTile}>
                  <video src={resolveMediaUrl(item.url)} muted playsInline preload="metadata" />
                  <span className={styles.playBadge}>▶</span>
                </div>
              )}
              <span className={styles.label}>{item.alt}</span>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
