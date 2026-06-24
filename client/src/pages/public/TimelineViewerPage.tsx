import { useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useTimelineStore } from '../../stores/timelineStore';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import TimelineShell from '../../components/timeline/TimelineShell';
import type { Theme } from '../../types';

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export default function TimelineViewerPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const initialEventId = searchParams.get('event');
  const previewEventId = searchParams.get('preview_event');
  const isPreview = searchParams.get('preview') === '1';
  const setLanguage = useTimelineStore((s) => s.setLanguage);
  const setViewMode = useTimelineStore((s) => s.setViewMode);
  const language = useTimelineStore((s) => s.language);

  const { data: project, isLoading, error } = useQuery({
    queryKey: ['timeline', slug, isPreview],
    queryFn: () =>
      isPreview && localStorage.getItem('token')
        ? api.projects.previewBySlug(slug!)
        : api.public.getTimeline(slug!),
    enabled: !!slug,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (isPreview) setViewMode('events');
  }, [isPreview, setViewMode]);

  useEffect(() => {
    if (project?.settings?.default_language) {
      setLanguage(project.settings.default_language);
    }
  }, [project, setLanguage]);

  useEffect(() => {
    if (!project) return;

    const lang = language;
    const title =
      (lang === 'ar' ? project.settings?.seo_title_ar : project.settings?.seo_title_en) ||
      (lang === 'ar' ? project.title_ar : project.title_en) ||
      project.title_en;
    const description =
      (lang === 'ar' ? project.settings?.seo_description_ar : project.settings?.seo_description_en) ||
      (lang === 'ar' ? project.description_ar : project.description_en) ||
      '';
    const ogImage = project.settings?.seo_og_image_url
      ? resolveMediaUrl(project.settings.seo_og_image_url)
      : project.cover_image_url
        ? resolveMediaUrl(project.cover_image_url)
        : '';
    const pageUrl = `${window.location.origin}/timeline/${project.slug}`;

    document.title = `${title} | Timeline`;
    setMetaTag('name', 'description', description);
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:type', 'website');
    setMetaTag('property', 'og:url', pageUrl);
    if (ogImage) setMetaTag('property', 'og:image', ogImage);
    setMetaTag('name', 'twitter:card', ogImage ? 'summary_large_image' : 'summary');
    setMetaTag('name', 'twitter:title', title);
    setMetaTag('name', 'twitter:description', description);
    if (ogImage) setMetaTag('name', 'twitter:image', ogImage);
  }, [project, language]);

  if (isLoading) return <LoadingSpinner fullScreen />;
  if (error || !project) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', flexDirection: 'column', gap: '1rem' }}>
        <h1 style={{ fontSize: '1.5rem' }}>Timeline Not Found</h1>
        <p style={{ color: 'var(--ss-text-muted)' }}>This timeline may not exist or is not published yet.</p>
      </div>
    );
  }

  const theme = project.theme as Theme;

  return (
    <TimelineShell
      project={project}
      theme={theme}
      initialEventId={initialEventId}
      isPreview={isPreview}
      previewEventId={previewEventId}
    />
  );
}
