import { useEffect, useCallback, useState, useMemo, useRef } from 'react';
import { AnimatePresence } from 'framer-motion';
import type { ProjectFull, Theme, Language } from '../../types';
import { useTimelineStore } from '../../stores/timelineStore';
import { useAutoplay } from '../../hooks/useAutoplay';
import { useTouchNavigation } from '../../hooks/useTouchNavigation';
import { trackTimelineEvent } from '../../lib/analytics';
import TimelineHeader from './TimelineHeader';
import TimelineSearch from './TimelineSearch';
import TimelineFilters from './TimelineFilters';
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
import WelcomeBanner from './WelcomeBanner';
import VisitorHints from './VisitorHints';
import ExploreProgress from './ExploreProgress';
import GuidedTourBar from './GuidedTourBar';
import PreviewWatermark from './PreviewWatermark';
import PreviewApprovalBadge from './PreviewApprovalBadge';
import KioskAttractLoop from './KioskAttractLoop';
import CinemaModeToggle from './CinemaModeToggle';
import JourneyFinale from './JourneyFinale';
import VisitorCounter from './VisitorCounter';
import ExecutiveWelcome from './ExecutiveWelcome';
import ImpactTotalsBanner from './ImpactTotalsBanner';
import OnThisDayBanner from './OnThisDayBanner';
import FeedbackTicker from './FeedbackTicker';
import SponsorSpotlight from './SponsorSpotlight';
import PresenterPanel from './PresenterPanel';
import AnniversaryCountdown from './AnniversaryCountdown';
import DailyHighlightBanner from './DailyHighlightBanner';
import AmbientSoundscape from './AmbientSoundscape';
import KioskGestureControls from './KioskGestureControls';
import LivePhotoWall from './LivePhotoWall';
import SponsorInterstitial from './SponsorInterstitial';
import SkipIntroButton from './SkipIntroButton';
import PersonalWelcomeCard from './PersonalWelcomeCard';
import FavoritesRecap from './FavoritesRecap';
import InAppAutoReel from './InAppAutoReel';
import { parseSponsors } from '../../lib/sponsors';
import { getDailyHighlightEvent } from '../../lib/dailyHighlight';
import {
  parseAudiencePaths,
  filterEventsByAudiencePath,
  getSavedAudiencePathId,
  isWelcomeCardDone,
  type AudiencePath,
} from '../../lib/audiencePaths';
import { switchDwellEvent, flushDwellTime } from '../../lib/dwellTracking';
import { getFavorites } from '../../lib/timelineEngagement';
import { publishPresenterState, subscribePresenterState } from '../../lib/presenterSync';
import { eventMatchesDepartment } from '../../lib/timelineSearch';
import { markEventViewed, areHintsDismissed } from '../../lib/timelineEngagement';

interface Props {
  project: ProjectFull;
  theme: Theme;
  initialEventId?: string | null;
  initialDepartmentId?: string | null;
  isPreview?: boolean;
  previewEventId?: string | null;
  previewToken?: string | null;
  welcomeName?: string | null;
  kioskAttract?: boolean;
  startTour?: boolean;
  showHints?: boolean;
  forceReplayWelcome?: boolean;
  presenterMode?: boolean;
  displayMode?: boolean;
  recapEventIds?: string[] | null;
}

const LAYOUT_MAP = {
  horizontal: HorizontalLayout,
  vertical: VerticalLayout,
  corporate: CorporateLayout,
  exhibition: ExhibitionLayout,
  museum: MuseumLayout,
  story: StoryLayout,
};

export default function TimelineShell({
  project,
  theme,
  initialEventId,
  initialDepartmentId,
  isPreview = false,
  previewEventId = null,
  previewToken = null,
  welcomeName = null,
  kioskAttract = false,
  startTour = false,
  showHints = false,
  forceReplayWelcome = false,
  presenterMode = false,
  displayMode = false,
  recapEventIds = null,
}: Props) {
  const language = useTimelineStore((s) => s.language);
  const viewMode = useTimelineStore((s) => s.viewMode);
  const setViewMode = useTimelineStore((s) => s.setViewMode);
  const activeEventIndex = useTimelineStore((s) => s.activeEventIndex);
  const setActiveEvent = useTimelineStore((s) => s.setActiveEvent);
  const markInteraction = useTimelineStore((s) => s.markInteraction);
  const bumpViewed = useTimelineStore((s) => s.bumpViewed);
  const startGuidedTour = useTimelineStore((s) => s.startGuidedTour);
  const setPreviewMode = useTimelineStore((s) => s.setPreviewMode);
  const setKioskAttract = useTimelineStore((s) => s.setKioskAttract);
  const isCinemaMode = useTimelineStore((s) => s.isCinemaMode);
  const favoritesRevision = useTimelineStore((s) => s.favoritesRevision);
  const tourStartedRef = useRef(false);
  const [welcomeCardDismissed, setWelcomeCardDismissed] = useState(() => isWelcomeCardDone(project.slug));
  const [audiencePathId, setAudiencePathId] = useState(() => getSavedAudiencePathId(project.slug));
  const [showFavoritesRecap, setShowFavoritesRecap] = useState(false);

  const filterYear = useTimelineStore((s) => s.filterYear);
  const filterCategoryId = useTimelineStore((s) => s.filterCategoryId);
  const filterTagId = useTimelineStore((s) => s.filterTagId);
  const setFilterCategoryId = useTimelineStore((s) => s.setFilterCategoryId);

  const displayProject = useMemo(() => {
    if (!isPreview || !previewEventId) return project;
    const filtered = (project.events || []).filter((e) => e.id === previewEventId);
    return filtered.length ? { ...project, events: filtered } : project;
  }, [project, isPreview, previewEventId]);

  const audiencePaths = useMemo(() => parseAudiencePaths(project.settings), [project.settings]);
  const activeAudiencePath = useMemo(
    () => audiencePaths.find((p) => p.id === audiencePathId) || null,
    [audiencePaths, audiencePathId]
  );

  const allEvents = useMemo(() => {
    let list = [...(displayProject.events || [])].sort((a, b) => a.sort_order - b.sort_order);
    list = filterEventsByAudiencePath(list, activeAudiencePath);
    if (recapEventIds?.length) {
      list = list.filter((e) => recapEventIds.includes(e.id));
    }
    return list;
  }, [displayProject.events, activeAudiencePath, recapEventIds]);

  const favoriteCount = useMemo(
    () => getFavorites(project.slug).length,
    [project.slug, favoritesRevision]
  );

  const events = useMemo(() => {
    return allEvents.filter((e) => {
      if (filterYear && String(e.year) !== filterYear) return false;
      if (viewMode === 'events' && filterCategoryId && !eventMatchesDepartment(e, filterCategoryId)) {
        return false;
      }
      if (viewMode === 'events' && filterTagId && !e.tags?.some((t) => t.id === filterTagId)) {
        return false;
      }
      return true;
    });
  }, [allEvents, filterYear, filterCategoryId, filterTagId, viewMode]);

  const filterResultCount = useMemo(() => {
    return allEvents.filter((e) => {
      if (filterYear && String(e.year) !== filterYear) return false;
      if (filterCategoryId && !eventMatchesDepartment(e, filterCategoryId)) return false;
      if (filterTagId && !e.tags?.some((t) => t.id === filterTagId)) return false;
      return true;
    }).length;
  }, [allEvents, filterYear, filterCategoryId, filterTagId]);

  useEffect(() => {
    if (viewMode !== 'events' || !filterCategoryId || allEvents.length === 0 || events.length > 0) return;
    setFilterCategoryId('');
  }, [viewMode, filterCategoryId, events.length, allEvents.length, setFilterCategoryId]);

  useEffect(() => {
    if (activeEventIndex >= events.length && events.length > 0) {
      setActiveEvent(0);
    }
  }, [events.length, activeEventIndex, setActiveEvent]);
  const splashKey = `splash-dismissed-${project.slug}`;
  const logoIntroKey = `logo-intro-${project.slug}`;
  const welcomeVideoUrl = project.settings?.welcome_video_url?.trim() || '';
  const welcomeVideoKey = `welcome-video-done-${project.slug}-${welcomeVideoUrl.slice(-24)}`;
  const [splashDismissed, setSplashDismissed] = useState(
    () => !forceReplayWelcome && sessionStorage.getItem(splashKey) === '1'
  );
  const [logoIntroDone, setLogoIntroDone] = useState(
    () => !forceReplayWelcome && sessionStorage.getItem(logoIntroKey) === '1'
  );
  const [welcomeVideoDone, setWelcomeVideoDone] = useState(
    () => !forceReplayWelcome && sessionStorage.getItem(welcomeVideoKey) === '1'
  );

  useEffect(() => {
    if (!forceReplayWelcome) return;
    sessionStorage.removeItem(welcomeVideoKey);
    sessionStorage.removeItem(splashKey);
    setWelcomeVideoDone(false);
    setSplashDismissed(false);
  }, [forceReplayWelcome, welcomeVideoKey, splashKey]);

  const welcomeVideoEnabled = Boolean(
    project.settings?.welcome_video_enabled && welcomeVideoUrl
  );
  const showSplash = Boolean(project.settings?.splash_enabled) && !splashDismissed;
  const showWelcomeVideo =
    !showSplash &&
    welcomeVideoEnabled &&
    !welcomeVideoDone;
  const showLogoIntro =
    !showSplash &&
    !showWelcomeVideo &&
    !splashDismissed &&
    Boolean(project.company_logo_url) &&
    !logoIntroDone;

  const completeWelcomeVideo = useCallback(() => {
    sessionStorage.setItem(welcomeVideoKey, '1');
    setWelcomeVideoDone(true);
  }, [welcomeVideoKey]);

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
    setPreviewMode(project.slug, previewToken, isPreview);
    setKioskAttract(kioskAttract);
  }, [project.slug, previewToken, isPreview, kioskAttract, setPreviewMode, setKioskAttract]);

  useEffect(() => {
    if (!startTour || !events.length || tourStartedRef.current) return;
    tourStartedRef.current = true;
    const featured = events.filter((e) => e.is_featured);
    const tourPool = featured.length > 0 ? featured : events.slice(0, Math.min(8, events.length));
    if (tourPool.length > 0) {
      startGuidedTour();
      const idx = events.findIndex((e) => e.id === tourPool[0].id);
      if (idx >= 0) setActiveEvent(idx);
    }
  }, [startTour, events, startGuidedTour, setActiveEvent]);

  useEffect(() => {
    if (!initialEventId || !events.length) return;
    const index = events.findIndex((e) => e.id === initialEventId);
    if (index >= 0) setActiveEvent(index);
  }, [initialEventId, events, setActiveEvent]);

  useEffect(() => {
    if (viewMode !== 'events' || !events.length) return;
    const event = events[activeEventIndex];
    if (!event) return;
    switchDwellEvent(project.slug, event.id);
    markEventViewed(project.slug, event.id);
    bumpViewed();
    trackTimelineEvent(project.slug, 'event_view', { event_id: event.id }, true);
    return () => flushDwellTime(project.slug);
  }, [project.slug, activeEventIndex, events, viewMode, bumpViewed]);

  const handleWelcomeStart = useCallback(
    (path: AudiencePath | null) => {
      setWelcomeCardDismissed(true);
      if (path) setAudiencePathId(path.id);
      setViewMode('events');
      setActiveEvent(0);
    },
    [setViewMode, setActiveEvent]
  );

  useEffect(() => {
    if (presenterMode || viewMode !== 'events' || !events.length) return;
    const e = events[activeEventIndex];
    publishPresenterState(project.slug, activeEventIndex, e?.id || null);
  }, [presenterMode, project.slug, activeEventIndex, events, viewMode]);

  useEffect(() => {
    if (presenterMode || !events.length) return;
    return subscribePresenterState(project.slug, (state) => {
      if (state.activeEventIndex >= 0 && state.activeEventIndex < events.length) {
        setActiveEvent(state.activeEventIndex);
      }
    });
  }, [presenterMode, project.slug, events.length, setActiveEvent]);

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
  const introActive = showSplash || showWelcomeVideo || showLogoIntro;
  const showWelcomeCard =
    !introActive &&
    !welcomeCardDismissed &&
    !isPreview &&
    Boolean(project.settings?.welcome_card_enabled || welcomeName);
  const showFeatured =
    (Boolean(project.settings?.featured_carousel_enabled) || isPreview) && !introActive;
  const showReel =
    (Boolean(project.settings?.highlights_reel_enabled) || isPreview) && !introActive;

  const approvalStatus = project.settings?.client_approval_status;
  const sponsors = useMemo(() => parseSponsors(project.settings), [project.settings]);
  const dailyHighlight = useMemo(
    () => (project.settings?.daily_highlight_enabled ? getDailyHighlightEvent(allEvents) : null),
    [project.settings?.daily_highlight_enabled, allEvents]
  );
  const skipIntroLabel = language === 'ar' ? 'تخطي المقدمة' : 'Skip intro';

  if (presenterMode) {
    return (
      <PresenterPanel
        project={project}
        theme={theme}
        language={language as Language}
        events={events}
      />
    );
  }

  if (displayMode) {
    return (
      <div
        className={styles.shell}
        data-display
        style={{
          background: theme.background_color,
          color: theme.text_color,
          fontFamily: language === 'ar' ? theme.font_family_ar : theme.font_family_en,
        }}
      >
        <main className={styles.main} style={{ minHeight: '100dvh' }}>
          <LayoutComponent events={events} theme={theme} language={language as Language} />
        </main>
        <MediaViewer />
        {kioskAttract && <KioskGestureControls eventCount={events.length} />}
      </div>
    );
  }

  return (
    <div
      className={styles.shell}
      data-cinema={isCinemaMode || undefined}
      onClick={handleInteraction}
      onTouchStart={handleInteraction}
      style={{
        background: theme.background_color,
        color: theme.text_color,
        fontFamily: language === 'ar' ? theme.font_family_ar : theme.font_family_en,
      }}
    >
      <AnimatePresence>
        {(showSplash || showWelcomeVideo) && (
          <SkipIntroButton
            key="skip-intro"
            onSkip={showSplash ? dismissSplash : completeWelcomeVideo}
            label={skipIntroLabel}
          />
        )}
        {showSplash && (
          <TimelineSplash
            key="splash"
            project={project}
            theme={theme}
            language={language as Language}
            onStart={dismissSplash}
          />
        )}
        {showWelcomeVideo && (
          <ExecutiveWelcome
            key={`welcome-${welcomeVideoUrl}`}
            project={project}
            theme={theme}
            language={language as Language}
            onComplete={completeWelcomeVideo}
          />
        )}
        {showLogoIntro && (
          <TimelineIntroLogo
            key="logo-intro"
            project={project}
            theme={theme}
            onComplete={completeLogoIntro}
          />
        )}
      </AnimatePresence>

      {!introActive && (
        <>
          {showWelcomeCard && (
            <PersonalWelcomeCard
              project={project}
              theme={theme}
              language={language as Language}
              visitorName={welcomeName}
              onStart={handleWelcomeStart}
            />
          )}
          {isPreview && <PreviewWatermark />}
          {isPreview && approvalStatus && (
            <PreviewApprovalBadge status={approvalStatus} language={language as Language} />
          )}
          {kioskAttract && (
            <KioskAttractLoop
              project={displayProject}
              theme={theme}
              language={language as Language}
              onDismiss={markInteraction}
            />
          )}
          {welcomeName && !project.settings?.welcome_card_enabled && (
            <WelcomeBanner name={welcomeName} theme={theme} language={language as Language} />
          )}
          <div data-cinema-chrome>
            <PreviewLogoBar project={project} theme={theme} />
            <TimelineHeader project={project} theme={theme} />
            {!isPreview && (
              <VisitorCounter
                slug={project.slug}
                project={project}
                theme={theme}
                language={language as Language}
              />
            )}
            {project.settings?.impact_totals_enabled && (
              <ImpactTotalsBanner events={allEvents} theme={theme} language={language as Language} />
            )}
            {project.settings?.on_this_day_enabled !== false && (
              <OnThisDayBanner
                slug={project.slug}
                events={allEvents}
                theme={theme}
                language={language as Language}
              />
            )}
            {project.settings?.anniversary_enabled && project.settings?.anniversary_date && (
              <AnniversaryCountdown
                targetDate={project.settings.anniversary_date}
                label={
                  (language === 'ar'
                    ? project.settings.anniversary_label_ar
                    : project.settings.anniversary_label_en) ||
                  project.title_en
                }
                theme={theme}
                language={language as Language}
              />
            )}
            {dailyHighlight && (
              <DailyHighlightBanner
                event={dailyHighlight}
                theme={theme}
                language={language as Language}
                onView={() => {
                  setViewMode('events');
                  const idx = events.findIndex((e) => e.id === dailyHighlight.id);
                  if (idx >= 0) setActiveEvent(idx);
                }}
              />
            )}
            {project.settings?.feedback_ticker_enabled && !isPreview && (
              <FeedbackTicker slug={project.slug} theme={theme} language={language as Language} />
            )}
            <ExploreProgress
              slug={project.slug}
              events={events}
              theme={theme}
              language={language as Language}
            />
            <TimelineFilters
              project={displayProject}
              theme={theme}
              language={language as Language}
              resultCount={filterResultCount}
              totalCount={allEvents.length}
            />
            <TimelineSearch slug={project.slug} project={displayProject} events={events} />
          </div>
          <main className={styles.main} data-cinema-main>
            {viewMode === 'departments' ? (
              <DepartmentsShowcase
                project={displayProject}
                theme={theme}
                language={language as Language}
                initialDepartmentId={initialDepartmentId}
              />
            ) : viewMode === 'events' ? (
              <div className={styles.eventsViewport} data-cinema-events>
                <LayoutComponent events={events} theme={theme} language={language as Language} />
                {showFeatured && events.length > 1 && !isCinemaMode && (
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
                {project.settings?.photo_wall_enabled && (
                  <LivePhotoWall slug={project.slug} theme={theme} language={language as Language} />
                )}
              </div>
            )}
          </main>
          <MediaViewer />
          {!isCinemaMode && (
            <GuidedTourBar events={events} theme={theme} language={language as Language} />
          )}
          <CinemaModeToggle language={language as Language} />
          {!isCinemaMode && (
            <JourneyFinale
              project={displayProject}
              theme={theme}
              language={language as Language}
              events={events}
              activeEventIndex={activeEventIndex}
              viewMode={viewMode}
            />
          )}
          {!isCinemaMode && showHints && !areHintsDismissed(project.slug) && (
            <VisitorHints slug={project.slug} theme={theme} language={language as Language} />
          )}
          {!isCinemaMode && project.settings?.sponsor_spotlight_enabled && sponsors.length > 0 && (
            <SponsorSpotlight sponsors={sponsors} theme={theme} language={language as Language} />
          )}
          {project.settings?.sponsor_interstitial_enabled && sponsors.length > 0 && viewMode === 'events' && (
            <SponsorInterstitial
              sponsors={sponsors}
              theme={theme}
              language={language as Language}
              eventIndex={activeEventIndex}
            />
          )}
          {project.settings?.soundscapes_enabled && !isCinemaMode && (
            <AmbientSoundscape project={project} theme={theme} language={language as Language} />
          )}
          {kioskAttract && !isCinemaMode && <KioskGestureControls eventCount={events.length} />}
          {project.settings?.in_app_reel_enabled && !isCinemaMode && !isPreview && (
            <InAppAutoReel project={displayProject} theme={theme} language={language as Language} />
          )}
          {project.settings?.favorites_recap_enabled &&
            favoriteCount > 0 &&
            !isCinemaMode &&
            !isPreview && (
              <button
                type="button"
                className={styles.recapFab}
                style={{ borderColor: `${theme.accent_color}55`, color: theme.accent_color }}
                onClick={() => setShowFavoritesRecap(true)}
              >
                ♥ {favoriteCount}
              </button>
            )}
          {showFavoritesRecap && (
            <FavoritesRecap
              slug={project.slug}
              theme={theme}
              language={language as Language}
              onClose={() => setShowFavoritesRecap(false)}
            />
          )}
          <div data-cinema-chrome>
            <TimelineCTA project={project} theme={theme} language={language as Language} />
            {project.settings?.show_shutter_branding && (
              <footer className={styles.branding}>
                <span>Powered by</span>
                <strong>Shutter Studio</strong>
              </footer>
            )}
          </div>
        </>
      )}
    </div>
  );
}
