import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useTimelineStore } from '../../stores/timelineStore';
import { resolveMediaUrl, bestImageUrl } from '../../lib/mediaUrl';
import { detectBrowserLanguage, getSavedLanguage } from '../../lib/timelineEngagement';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import TimelineShell from '../../components/timeline/TimelineShell';
import AccessGate from '../../components/timeline/AccessGate';
import { applyReducedMotionClass } from '../../lib/reducedMotion';
import { registerTimelineServiceWorker } from '../../lib/registerServiceWorker';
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
  const initialView = searchParams.get('view');
  const initialDepartmentId = searchParams.get('dept');
  const previewToken = searchParams.get('token');
  const isPreview = searchParams.get('preview') === '1';
  const welcomeName = searchParams.get('welcome') || searchParams.get('name');
  const kioskAttract = searchParams.get('kiosk') === '1';
  const startTour = searchParams.get('tour') === '1';
  const langParam = searchParams.get('lang');
  const setLanguage = useTimelineStore((s) => s.setLanguage);
  const setViewMode = useTimelineStore((s) => s.setViewMode);
  const language = useTimelineStore((s) => s.language);

  const { data: project, isLoading, error } = useQuery({
    queryKey: ['timeline', slug, isPreview, previewToken],
    queryFn: () => {
      if (isPreview && previewToken) {
        return api.public.previewTimeline(slug!, previewToken);
      }
      if (isPreview && localStorage.getItem('token')) {
        return api.projects.previewBySlug(slug!);
      }
      return api.public.getTimeline(slug!);
    },
    enabled: !!slug,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (initialView === 'timeline' || initialView === 'events' || initialView === 'departments') {
      setViewMode(initialView);
    } else if (isPreview) {
      setViewMode('events');
    }
  }, [initialView, isPreview, setViewMode]);

  useEffect(() => {
    if (!project || !slug) return;

    if (langParam === 'en' || langParam === 'ar') {
      setLanguage(langParam);
      return;
    }

    const saved = getSavedLanguage(slug);
    if (saved) {
      setLanguage(saved);
      return;
    }

    const browser = detectBrowserLanguage();
    setLanguage(browser === 'ar' ? 'ar' : project.settings?.default_language || 'en');
  }, [project, slug, langParam, setLanguage]);

  useEffect(() => {
    if (!project) return;

    const lang = language;
    const eventForOg = initialEventId
      ? project.events?.find((e) => e.id === initialEventId)
      : null;

    const title =
      (eventForOg
        ? (lang === 'ar' ? eventForOg.title_ar : eventForOg.title_en) || eventForOg.title_en
        : null) ||
      (lang === 'ar' ? project.settings?.seo_title_ar : project.settings?.seo_title_en) ||
      (lang === 'ar' ? project.title_ar : project.title_en) ||
      project.title_en;
    const description =
      (eventForOg
        ? (lang === 'ar' ? eventForOg.description_ar : eventForOg.description_en) || ''
        : '') ||
      (lang === 'ar' ? project.settings?.seo_description_ar : project.settings?.seo_description_en) ||
      (lang === 'ar' ? project.description_ar : project.description_en) ||
      '';
    const eventImage = eventForOg?.images?.[0]
      ? bestImageUrl(eventForOg.images[0])
      : eventForOg?.cover_image_url
        ? resolveMediaUrl(eventForOg.cover_image_url)
        : '';
    const ogImage = eventImage
      || (project.settings?.seo_og_image_url
        ? resolveMediaUrl(project.settings.seo_og_image_url)
        : project.cover_image_url
          ? resolveMediaUrl(project.cover_image_url)
          : '');
    const pageUrl = initialEventId
      ? `${window.location.origin}/timeline/${project.slug}?view=events&event=${initialEventId}`
      : `${window.location.origin}/timeline/${project.slug}`;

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
  }, [project, language, initialEventId]);

  const showHints = searchParams.get('hints') !== '0';
  const forceReplayWelcome = searchParams.get('welcome_video') === '1';
  const presenterMode = searchParams.get('presenter') === '1' || searchParams.get('controller') === '1';
  const displayMode = searchParams.get('display') === '1';
  const recapToken = searchParams.get('recap');
  const [recapEventIds, setRecapEventIds] = useState<string[] | null>(null);

  useEffect(() => {
    if (!recapToken || !slug) return;
    api.public
      .getFavoritesRecap(slug, recapToken)
      .then((data) => {
        setRecapEventIds(data.event_ids);
        setViewMode('events');
      })
      .catch(() => setRecapEventIds(null));
  }, [recapToken, slug, setViewMode]);

  useEffect(() => applyReducedMotionClass(), []);

  useEffect(() => {
    if (!project?.slug) return;
    registerTimelineServiceWorker(project.slug, project.settings?.offline_cache_enabled ?? false);
  }, [project?.slug, project?.settings?.offline_cache_enabled]);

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
    <AccessGate project={project} theme={theme}>
      <TimelineShell
        project={project}
        theme={theme}
        initialEventId={initialEventId}
        initialDepartmentId={initialDepartmentId}
        isPreview={isPreview}
        previewEventId={previewEventId}
        previewToken={previewToken}
        welcomeName={welcomeName}
        kioskAttract={kioskAttract}
        startTour={startTour}
        showHints={showHints}
        forceReplayWelcome={forceReplayWelcome}
        presenterMode={presenterMode}
        displayMode={displayMode}
        recapEventIds={recapEventIds}
      />
    </AccessGate>
  );
}
