import { useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Monitor } from 'lucide-react';
import type { ProjectFull, Theme, Language, TimelineEvent } from '../../types';
import { getLocalizedField } from '../../types';
import { useTimelineStore } from '../../stores/timelineStore';
import { publishPresenterState, subscribePresenterState } from '../../lib/presenterSync';
import styles from './PresenterPanel.module.css';

interface Props {
  project: ProjectFull;
  theme: Theme;
  language: Language;
  events: TimelineEvent[];
}

export default function PresenterPanel({ project, theme, language, events }: Props) {
  const activeEventIndex = useTimelineStore((s) => s.activeEventIndex);
  const setActiveEvent = useTimelineStore((s) => s.setActiveEvent);
  const setViewMode = useTimelineStore((s) => s.setViewMode);

  const event = events[activeEventIndex] || events[0];
  const notes = event
    ? getLocalizedField(event, 'speaker_notes', language) ||
      getLocalizedField(event, 'description', language)
    : '';

  useEffect(() => {
    setViewMode('events');
  }, [setViewMode]);

  useEffect(() => {
    if (!events.length) return;
    const e = events[activeEventIndex];
    publishPresenterState(project.slug, activeEventIndex, e?.id || null);
  }, [project.slug, activeEventIndex, events]);

  useEffect(() => {
    return subscribePresenterState(project.slug, (state) => {
      if (state.activeEventIndex >= 0 && state.activeEventIndex < events.length) {
        setActiveEvent(state.activeEventIndex);
      }
    });
  }, [project.slug, events.length, setActiveEvent]);

  const go = (delta: number) => {
    const next = Math.max(0, Math.min(events.length - 1, activeEventIndex + delta));
    setActiveEvent(next);
    publishPresenterState(project.slug, next, events[next]?.id || null);
  };

  const title = useMemo(
    () => getLocalizedField(project, 'title', language),
    [project, language]
  );

  if (!event) {
    return (
      <div className={styles.shell} style={{ background: theme.background_color, color: theme.text_color }}>
        <p>{language === 'ar' ? 'لا توجد أحداث' : 'No events in this timeline.'}</p>
      </div>
    );
  }

  return (
    <div className={styles.shell} style={{ background: theme.background_color, color: theme.text_color }}>
      <header className={styles.header} style={{ borderColor: `${theme.accent_color}33` }}>
        <div>
          <span className={styles.badge} style={{ color: theme.accent_color }}>
            <Monitor size={14} /> {language === 'ar' ? 'وضع المقدم' : 'Presenter mode'}
          </span>
          <h1>{title}</h1>
          <p>{project.company_name}</p>
        </div>
        <span className={styles.counter} style={{ color: theme.accent_color }}>
          {activeEventIndex + 1} / {events.length}
        </span>
      </header>

      <main className={styles.main}>
        <div className={styles.eventMeta}>
          {event.year && <span className={styles.year} style={{ color: theme.accent_color }}>{event.year}</span>}
          <h2>{getLocalizedField(event, 'title', language)}</h2>
        </div>
        <div className={styles.notesBox} style={{ borderColor: `${theme.accent_color}33` }}>
          <h3>{language === 'ar' ? 'ملاحظات المتحدث' : 'Speaker notes'}</h3>
          <p>{notes || (language === 'ar' ? 'لا توجد ملاحظات لهذا الحدث.' : 'No speaker notes for this event.')}</p>
        </div>
        <p className={styles.hint}>
          {language === 'ar'
            ? 'افتح الخط الزمني على الشاشة الرئيسية — التنقل هنا يزامن العرض.'
            : 'Open the main timeline on the big screen — navigation here syncs the display.'}
        </p>
      </main>

      <footer className={styles.footer} style={{ borderColor: `${theme.accent_color}33` }}>
        <button type="button" className={styles.navBtn} disabled={activeEventIndex <= 0} onClick={() => go(-1)}>
          <ChevronLeft size={20} />
          {language === 'ar' ? 'السابق' : 'Previous'}
        </button>
        <button
          type="button"
          className={styles.navBtnPrimary}
          style={{ background: theme.primary_color }}
          disabled={activeEventIndex >= events.length - 1}
          onClick={() => go(1)}
        >
          {language === 'ar' ? 'التالي' : 'Next'}
          <ChevronRight size={20} />
        </button>
      </footer>
    </div>
  );
}
