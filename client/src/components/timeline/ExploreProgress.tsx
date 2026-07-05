import { useMemo, useState } from 'react';
import { Compass, Heart, Play } from 'lucide-react';
import type { Theme, Language, TimelineEvent } from '../../types';
import { getLocalizedField } from '../../types';
import { useTimelineStore } from '../../stores/timelineStore';
import { getFavorites, getViewedEventIds } from '../../lib/timelineEngagement';
import styles from './ExploreProgress.module.css';

interface Props {
  slug: string;
  events: TimelineEvent[];
  theme: Theme;
  language: Language;
}

export function getTourEvents(events: TimelineEvent[]): TimelineEvent[] {
  const featured = events.filter((e) => e.is_featured);
  if (featured.length > 0) return featured;
  return events.slice(0, Math.min(8, events.length));
}

export default function ExploreProgress({ slug, events, theme, language }: Props) {
  const viewedRevision = useTimelineStore((s) => s.viewedRevision);
  const favoritesRevision = useTimelineStore((s) => s.favoritesRevision);
  const guidedTourActive = useTimelineStore((s) => s.guidedTourActive);
  const startGuidedTour = useTimelineStore((s) => s.startGuidedTour);
  const setActiveEvent = useTimelineStore((s) => s.setActiveEvent);
  const [showFavorites, setShowFavorites] = useState(false);

  const viewedCount = useMemo(() => {
    void viewedRevision;
    const viewed = getViewedEventIds(slug);
    return events.filter((e) => viewed.includes(e.id)).length;
  }, [slug, events, viewedRevision]);

  const favoriteIds = useMemo(() => {
    void favoritesRevision;
    return getFavorites(slug);
  }, [slug, favoritesRevision]);

  const favoriteEvents = useMemo(
    () => events.filter((e) => favoriteIds.includes(e.id)),
    [events, favoriteIds]
  );

  const tourEvents = useMemo(() => getTourEvents(events), [events]);
  const total = events.length;
  const pct = total > 0 ? Math.round((viewedCount / total) * 100) : 0;
  const t = (en: string, ar: string) => (language === 'ar' ? ar : en);

  if (total === 0) return null;

  const startTour = () => {
    if (!tourEvents.length) return;
    startGuidedTour();
    const idx = events.findIndex((e) => e.id === tourEvents[0].id);
    if (idx >= 0) setActiveEvent(idx);
  };

  const jumpToEvent = (eventId: string) => {
    const idx = events.findIndex((e) => e.id === eventId);
    if (idx >= 0) setActiveEvent(idx);
  };

  return (
    <>
      <div className={styles.bar} style={{ borderColor: `${theme.accent_color}22` }}>
        <span className={styles.label} style={{ color: theme.accent_color }}>
          {t('Explored', 'استكشفت')} {viewedCount}/{total} ({pct}%)
        </span>
        <div className={styles.track}>
          <div
            className={styles.fill}
            style={{ width: `${pct}%`, background: theme.accent_color }}
          />
        </div>
        {!guidedTourActive && tourEvents.length > 1 && (
          <button
            type="button"
            className={styles.tourBtn}
            style={{ borderColor: `${theme.accent_color}55`, color: theme.accent_color }}
            onClick={startTour}
          >
            <Play size={14} />
            {t('Highlights tour', 'جولة أبرز المحطات')}
          </button>
        )}
        {favoriteIds.length > 0 && (
          <button
            type="button"
            className={styles.favBtn}
            style={{ borderColor: `${theme.accent_color}55`, color: theme.accent_color }}
            onClick={() => setShowFavorites((v) => !v)}
          >
            <Heart size={14} fill="currentColor" />
            {favoriteIds.length}
          </button>
        )}
        {guidedTourActive && (
          <span className={styles.label} style={{ color: theme.text_color, opacity: 0.8 }}>
            <Compass size={14} style={{ verticalAlign: 'middle', marginInlineEnd: 4 }} />
            {t('Tour active', 'الجولة نشطة')}
          </span>
        )}
      </div>
      {showFavorites && favoriteEvents.length > 0 && (
        <div className={styles.favPanel}>
          {favoriteEvents.map((e) => (
            <button
              key={e.id}
              type="button"
              className={styles.favChip}
              style={{ borderColor: `${theme.accent_color}44`, color: theme.text_color }}
              onClick={() => jumpToEvent(e.id)}
            >
              {getLocalizedField(e, 'title', language)}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
