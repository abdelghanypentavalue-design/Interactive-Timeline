import { useEffect, useMemo, useState } from 'react';
import type { ProjectFull, Theme, Language } from '../../types';
import { getLocalizedField } from '../../types';
import { bestImageUrl, resolveMediaUrl } from '../../lib/mediaUrl';
import { getFeaturedEvents } from '../../lib/highlightMedia';
import styles from './KioskAttractLoop.module.css';

interface Props {
  project: ProjectFull;
  theme: Theme;
  language: Language;
  idleMs?: number;
  onDismiss: () => void;
}

function eventCover(event: NonNullable<ProjectFull['events']>[number]): string | null {
  if (event.images?.[0]) return bestImageUrl(event.images[0]);
  if (event.cover_image_url) return resolveMediaUrl(event.cover_image_url);
  return null;
}

export default function KioskAttractLoop({
  project,
  theme,
  language,
  idleMs = 45000,
  onDismiss,
}: Props) {
  const [active, setActive] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);

  const slides = useMemo(() => {
    const featured = getFeaturedEvents(project);
    const pool = featured.length > 0 ? featured : project.events || [];
    return pool
      .map((e) => ({ event: e, cover: eventCover(e) }))
      .filter((s) => s.cover);
  }, [project]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(timer);
      if (active) return;
      timer = setTimeout(() => setActive(true), idleMs);
    };
    const events = ['mousedown', 'touchstart', 'keydown', 'scroll'] as const;
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [idleMs, active]);

  useEffect(() => {
    if (!active || slides.length <= 1) return;
    const id = setInterval(() => {
      setSlideIndex((i) => (i + 1) % slides.length);
    }, 6000);
    return () => clearInterval(id);
  }, [active, slides.length]);

  useEffect(() => {
    if (!active) return;
    const tryFs = async () => {
      try {
        if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      } catch {
        /* ignore */
      }
    };
    tryFs();
  }, [active]);

  if (!active) return null;

  const title = getLocalizedField(project, 'title', language);
  const t = (en: string, ar: string) => (language === 'ar' ? ar : en);
  const slide = slides[slideIndex];

  const handleDismiss = () => {
    setActive(false);
    onDismiss();
  };

  return (
    <div
      className={styles.overlay}
      onClick={handleDismiss}
      onKeyDown={(e) => e.key === 'Enter' && handleDismiss()}
      role="button"
      tabIndex={0}
      style={{ color: theme.text_color }}
    >
      <div className={styles.content}>
        {project.company_logo_url && (
          <img src={resolveMediaUrl(project.company_logo_url)} alt="" className={styles.logo} />
        )}
        {slide?.cover ? (
          <>
            <img src={slide.cover} alt="" className={styles.slide} />
            <p className={styles.slideTitle}>
              {getLocalizedField(slide.event, 'title', language)}
            </p>
          </>
        ) : (
          <>
            <h2 className={styles.title}>{title}</h2>
            <p className={styles.subtitle}>
              {getLocalizedField(project, 'description', language) ||
                t('Discover our journey', 'اكتشف رحلتنا')}
            </p>
          </>
        )}
        <p className={styles.hint}>{t('Touch anywhere to explore', 'المس الشاشة للاستكشاف')}</p>
      </div>
    </div>
  );
}
