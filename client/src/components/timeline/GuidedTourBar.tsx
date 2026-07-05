import type { TimelineEvent, Theme, Language } from '../../types';
import { getLocalizedField } from '../../types';
import { useTimelineStore } from '../../stores/timelineStore';
import { getTourEvents } from './ExploreProgress';
import styles from './GuidedTourBar.module.css';

interface Props {
  events: TimelineEvent[];
  theme: Theme;
  language: Language;
}

export default function GuidedTourBar({ events, theme, language }: Props) {
  const guidedTourActive = useTimelineStore((s) => s.guidedTourActive);
  const guidedTourStep = useTimelineStore((s) => s.guidedTourStep);
  const stopGuidedTour = useTimelineStore((s) => s.stopGuidedTour);
  const setGuidedTourStep = useTimelineStore((s) => s.setGuidedTourStep);
  const setActiveEvent = useTimelineStore((s) => s.setActiveEvent);

  const tourEvents = getTourEvents(events);

  if (!guidedTourActive || tourEvents.length === 0) return null;

  const current = tourEvents[guidedTourStep];
  const title = current ? getLocalizedField(current, 'title', language) : '';
  const t = (en: string, ar: string) => (language === 'ar' ? ar : en);
  const isLast = guidedTourStep >= tourEvents.length - 1;

  const goNext = () => {
    if (isLast) {
      stopGuidedTour();
      return;
    }
    const nextStep = guidedTourStep + 1;
    const nextEvent = tourEvents[nextStep];
    setGuidedTourStep(nextStep);
    const idx = events.findIndex((e) => e.id === nextEvent.id);
    if (idx >= 0) setActiveEvent(idx);
  };

  return (
    <div
      className={styles.bar}
      style={{
        background: `${theme.background_color}ee`,
        borderColor: `${theme.accent_color}55`,
        color: theme.text_color,
      }}
    >
      <span className={styles.step} style={{ color: theme.accent_color }}>
        {guidedTourStep + 1} / {tourEvents.length}
      </span>
      <span className={styles.title}>{title}</span>
      <button
        type="button"
        className={styles.btn}
        style={{ borderColor: theme.accent_color, color: theme.accent_color }}
        onClick={goNext}
      >
        {isLast ? t('Finish', 'إنهاء') : t('Next highlight', 'المحطة التالية')}
      </button>
      <button type="button" className={styles.exit} onClick={stopGuidedTour}>
        {t('Exit tour', 'إنهاء الجولة')}
      </button>
    </div>
  );
}
