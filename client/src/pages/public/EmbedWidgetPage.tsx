import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useTimelineStore } from '../../stores/timelineStore';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import FeaturedCarousel from '../../components/timeline/FeaturedCarousel';
import HighlightsReel from '../../components/timeline/HighlightsReel';
import MediaViewer from '../../components/timeline/MediaViewer';
import type { Theme, Language } from '../../types';
import styles from './EmbedWidgetPage.module.css';

export default function EmbedWidgetPage() {
  const { slug, widget } = useParams<{ slug: string; widget: string }>();
  const language = useTimelineStore((s) => s.language);
  const setLanguage = useTimelineStore((s) => s.setLanguage);

  const { data: project, isLoading, error } = useQuery({
    queryKey: ['embed', slug, widget],
    queryFn: () => api.public.getTimeline(slug!),
    enabled: !!slug,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (project?.settings?.default_language) {
      setLanguage(project.settings.default_language);
    }
  }, [project, setLanguage]);

  useEffect(() => {
    if (!project?.theme) return;
    const theme = project.theme as Theme;
    const root = document.documentElement;
    root.style.setProperty('--tl-primary', theme.primary_color);
    root.style.setProperty('--tl-secondary', theme.secondary_color);
    root.style.setProperty('--tl-background', theme.background_color);
    root.style.setProperty('--tl-text', theme.text_color);
    root.style.setProperty('--tl-accent', theme.accent_color);
    document.body.style.background = theme.background_color;
    document.body.style.color = theme.text_color;
    document.body.style.margin = '0';
  }, [project]);

  if (isLoading) return <LoadingSpinner fullScreen />;
  if (error || !project || !widget) {
    return <div className={styles.error}>Widget not available</div>;
  }

  const theme = project.theme as Theme;
  const lang = language as Language;
  const events = [...(project.events || [])].sort((a, b) => a.sort_order - b.sort_order);
  const type = widget.toLowerCase();

  return (
    <div
      className={styles.page}
      style={{
        background: theme.background_color,
        color: theme.text_color,
        fontFamily: lang === 'ar' ? theme.font_family_ar : theme.font_family_en,
      }}
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
    >
      {type === 'carousel' && events.length > 0 && (
        <FeaturedCarousel project={project} theme={theme} language={lang} events={events} />
      )}
      {type === 'reel' && <HighlightsReel project={project} theme={theme} language={lang} />}
      {type !== 'carousel' && type !== 'reel' && (
        <p className={styles.error}>Unknown widget. Use /embed/{slug}/carousel or /embed/{slug}/reel</p>
      )}
      <MediaViewer />
      <a
        className={styles.brand}
        href={`/timeline/${project.slug}`}
        target="_blank"
        rel="noreferrer"
        style={{ color: theme.accent_color }}
      >
        {lang === 'ar' ? 'عرض الخط الزمني الكامل' : 'View full timeline'} →
      </a>
    </div>
  );
}
