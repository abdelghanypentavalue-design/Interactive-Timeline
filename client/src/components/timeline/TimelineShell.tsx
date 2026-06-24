import { useEffect, useCallback, useState, useMemo } from 'react';
import { AnimatePresence } from 'framer-motion';
import type { ProjectFull, Theme, Language } from '../../types';
import { useTimelineStore } from '../../stores/timelineStore';
import { useAutoplay } from '../../hooks/useAutoplay';
import { useTouchNavigation } from '../../hooks/useTouchNavigation';
import { trackTimelineEvent } from '../../lib/analytics';
import TimelineHeader from './TimelineHeader';
import TimelineSearch from './TimelineSearch';
import TimelineSplash from './TimelineSplash';
import TimelineIntroLogo from './TimelineIntroLogo';
import TimelineCTA from './TimelineCTA';
import FeaturedCarousel from './FeaturedCarousel';
import HighlightsReel from './HighlightsReel';
import PhotoMosaicWall from './PhotoMosaicWall';
import PreviewLogoBar from './PreviewLogoBar';
import MediaViewer from './MediaViewer';
import DepartmentsShowcase from './DepartmentsShowcase';
import HorizontalLayout from './layouts/HorizontalLayout';
import VerticalLayout from './layouts/VerticalLayout';
import CorporateLayout from './layouts/CorporateLayout';
import ExhibitionLayout from './layouts/ExhibitionLayout';
import MuseumLayout from './layouts/MuseumLayout';
import StoryLayout from './layouts/StoryLayout';
import styles from './TimelineShell.module.css';

interface Props {
  project: ProjectFull;
  theme: Theme;
  initialEventId?: string | null;
  isPreview?: boolean;
  previewEventId?: string | null;
}

const LAYOUT_MAP = {
  horizontal: HorizontalLayout,
  vertical: VerticalLayout,
  corporate: CorporateLayout,
  exhibition: ExhibitionLayout,
  museum: MuseumLayout,
  story: StoryLayout,
};

export default function TimelineShell({ project, theme, initialEventId, isPreview = false, previewEventId = null }: Props) {
  const language = useTimelineStore((s) => s.language);
  const viewMode = useTimelineStore((s) => s.viewMode);
  const activeEventIndex = useTimelineStore((s) => s.activeEventIndex);
  const setActiveEvent = useTimelineStore((s) => s.setActiveEvent);
  const markInteraction = useTimelineStore((s) => s.markInteraction);

  const displayProject = useMemo(() => {
    if (!isPreview || !previewEventId) return project;
    const filtered = (project.events || []).filter((e) => e.id === previewEventId);
    return filtered.length ? { ...project, events: filtered } : project;
  }, [project, isPreview, previewEventId]);

  const events = useMemo(
    () => [...(displayProject.events || [])].sort((a, b) => a.sort_order - b.sort_order),
    [displayProject.events]
  );
  const splashKey = `splash-dismissed-${project.slug}`;
  const logoIntroKey = `logo-intro-${project.slug}`;
  const [splashDismissed, setSplashDismissed] = useState(
    () => sessionStorage.getItem(splashKey) === '1'
  );
  const [logoIntroDone, setLogoIntroDone] = useState(
    () => sessionStorage.getItem(logoIntroKey) === '1'
  );
  const showSplash = Boolean(project.settings?.splash_enabled) && !splashDismissed;
  const showLogoIntro =
    !showSplash &&
    !splashDismissed &&
    Boolean(project.company_logo_url) &&
    !logoIntroDone;

  useAutoplay(events.length, project.settings?.autoplay_enabled ?? true, project.settings?.autoplay_interval_ms ?? 8000);
  useTouchNavigation(events.length);

  const handleInteraction = useCallback(() => {
    markInteraction();
  }, [markInteraction]);

  const dismissSplash = useCallback(() => {
    sessionStorage.setItem(splashKey, '1');
    setSplashDismissed(true);
  }, [splashKey]);

  const completeLogoIntro = useCallback(() => {
    sessionStorage.setItem(logoIntroKey, '1');
    setLogoIntroDone(true);
  }, [logoIntroKey]);

  useEffect(() => {
    trackTimelineEvent(project.slug, 'page_view', undefined, true);
  }, [project.slug]);

  useEffect(() => {
    if (!initialEventId || !events.length) return;
    const index = events.findIndex((e) => e.id === initialEventId);
    if (index >= 0) setActiveEvent(index);
  }, [initialEventId, events, setActiveEvent]);

  useEffect(() => {
    if (viewMode !== 'events' || !events.length) return;
    const event = events[activeEventIndex];
    if (!event) return;
    trackTimelineEvent(project.slug, 'event_view', { event_id: event.id }, true);
  }, [project.slug, activeEventIndex, events, viewMode]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--tl-primary', theme.primary_color);
    root.style.setProperty('--tl-secondary', theme.secondary_color);
    root.style.setProperty('--tl-background', theme.background_color);
    root.style.setProperty('--tl-text', theme.text_color);
    root.style.setProperty('--tl-accent', theme.accent_color);
    root.style.setProperty('--tl-font-en', theme.font_family_en);
    root.style.setProperty('--tl-font-ar', theme.font_family_ar);
    document.body.style.background = theme.background_color;
    document.body.style.color = theme.text_color;
  }, [theme]);

  useEffect(() => {
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        useTimelineStore.setState({ isKioskMode: false });
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const LayoutComponent = LAYOUT_MAP[project.layout_style] || HorizontalLayout;
  const introActive = showSplash || showLogoIntro;
  const showFeatured =
    (Boolean(project.settings?.featured_carousel_enabled) || isPreview) && !introActive;
  const showReel =
    (Boolean(project.settings?.highlights_reel_enabled) || isPreview) && !introActive;

  return (
    <div
      className={styles.shell}
      onClick={handleInteraction}
      onTouchStart={handleInteraction}
      style={{
        background: theme.background_color,
        color: theme.text_color,
        fontFamily: language === 'ar' ? theme.font_family_ar : theme.font_family_en,
      }}
    >
      <AnimatePresence>
        {showSplash && (
          <TimelineSplash
            project={project}
            theme={theme}
            language={language as Language}
            onStart={dismissSplash}
          />
        )}
        {showLogoIntro && (
          <TimelineIntroLogo
            project={project}
            theme={theme}
            onComplete={completeLogoIntro}
          />
        )}
      </AnimatePresence>

      {!introActive && (
        <>
          <PreviewLogoBar project={project} theme={theme} />
          <TimelineHeader project={project} theme={theme} />
          <TimelineSearch slug={project.slug} events={events} />
          <main className={styles.main}>
            {viewMode === 'departments' ? (
              <DepartmentsShowcase project={displayProject} theme={theme} language={language as Language} />
            ) : viewMode === 'events' ? (
              <div className={styles.eventsViewport}>
                <LayoutComponent events={events} theme={theme} language={language as Language} />
                {showFeatured && events.length > 1 && (
                  <FeaturedCarousel
                    project={displayProject}
                    theme={theme}
                    language={language as Language}
                    events={events}
                  />
                )}
              </div>
            ) : (
              <div className={styles.timelineViewport}>
                <PhotoMosaicWall
                  project={displayProject}
                  theme={theme}
                  language={language as Language}
                />
                {showReel && (
                  <HighlightsReel project={displayProject} theme={theme} language={language as Language} />
                )}
              </div>
            )}
          </main>
          <MediaViewer />
          <TimelineCTA project={project} theme={theme} language={language as Language} />
          {project.settings?.show_shutter_branding && (
            <footer className={styles.branding}>
              <span>Powered by</span>
              <strong>Shutter Studio</strong>
            </footer>
          )}
        </>
      )}
    </div>
  );
}
