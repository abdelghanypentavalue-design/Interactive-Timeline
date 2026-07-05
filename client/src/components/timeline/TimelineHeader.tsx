import { Search, Globe, LayoutGrid, Building2, Maximize, Minimize, CalendarDays } from 'lucide-react';
import type { ProjectFull, Theme } from '../../types';
import { useTimelineStore } from '../../stores/timelineStore';
import { trackTimelineEvent } from '../../lib/analytics';
import { getLocalizedField } from '../../types';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import { saveLanguageChoice } from '../../lib/timelineEngagement';
import styles from './TimelineHeader.module.css';

interface Props {
  project: ProjectFull;
  theme: Theme;
}

export default function TimelineHeader({ project, theme }: Props) {
  const language = useTimelineStore((s) => s.language);
  const viewMode = useTimelineStore((s) => s.viewMode);
  const isKioskMode = useTimelineStore((s) => s.isKioskMode);
  const setLanguage = useTimelineStore((s) => s.setLanguage);
  const setViewMode = useTimelineStore((s) => s.setViewMode);
  const setSearchOpen = useTimelineStore((s) => s.setSearchOpen);
  const toggleKioskMode = useTimelineStore((s) => s.toggleKioskMode);
  const markInteraction = useTimelineStore((s) => s.markInteraction);

  const title = getLocalizedField(project, 'title', language);
  const hasDepartments = (project.categories?.length || 0) > 0;
  const hasLogoBar = Boolean(project.company_logo_url);

  return (
    <header
      className={`${styles.header} ${hasLogoBar ? styles.headerCompact : ''}`}
      style={{ borderColor: `${theme.accent_color}33` }}
    >
      <div className={styles.titleSection}>
        {!hasLogoBar && project.cover_image_url && (
          <img src={resolveMediaUrl(project.cover_image_url)} alt="" className={styles.headerLogo} />
        )}
        {!hasLogoBar && (
          <>
            <h1 className={styles.title} style={{ color: theme.text_color }}>{title}</h1>
            {project.company_name && (
              <span className={styles.company} style={{ color: theme.accent_color }}>{project.company_name}</span>
            )}
          </>
        )}
      </div>

      <nav className={styles.viewNav}>
        <button
          type="button"
          className={viewMode === 'timeline' ? styles.viewActive : ''}
          style={viewMode === 'timeline' ? { color: theme.accent_color, borderColor: theme.accent_color } : {}}
          onClick={() => { setViewMode('timeline'); markInteraction(); }}
        >
          <LayoutGrid size={16} />
          <span>{language === 'ar' ? 'الخط الزمني' : 'Timeline'}</span>
        </button>
        <button
          type="button"
          className={viewMode === 'events' ? styles.viewActive : ''}
          style={viewMode === 'events' ? { color: theme.accent_color, borderColor: theme.accent_color } : {}}
          onClick={() => { setViewMode('events'); markInteraction(); }}
        >
          <CalendarDays size={16} />
          <span>{language === 'ar' ? 'الأحداث' : 'Events'}</span>
        </button>
        {hasDepartments && (
          <button
            type="button"
            className={viewMode === 'departments' ? styles.viewActive : ''}
            style={viewMode === 'departments' ? { color: theme.accent_color, borderColor: theme.accent_color } : {}}
            onClick={() => { setViewMode('departments'); markInteraction(); }}
          >
            <Building2 size={16} />
            <span>{language === 'ar' ? 'الأقسام' : 'Departments'}</span>
          </button>
        )}
      </nav>

      <div className={styles.actions}>
        <button
          className={styles.actionBtn}
          onClick={() => toggleKioskMode()}
          aria-label={isKioskMode ? 'Exit presentation mode' : 'Presentation mode'}
          style={{ color: theme.text_color }}
          title={language === 'ar' ? 'وضع العرض' : 'Presentation mode'}
        >
          {isKioskMode ? <Minimize size={20} /> : <Maximize size={20} />}
        </button>
        <button
          className={styles.actionBtn}
          onClick={() => { setSearchOpen(true); markInteraction(); }}
          aria-label="Search"
          style={{ color: theme.text_color }}
        >
          <Search size={20} />
        </button>
        <button
          className={styles.langBtn}
          onClick={() => {
            const next = language === 'en' ? 'ar' : 'en';
            setLanguage(next);
            saveLanguageChoice(project.slug, next);
            trackTimelineEvent(project.slug, 'language_switch', { language: next });
            markInteraction();
          }}
          aria-label="Switch language"
          style={{ borderColor: theme.accent_color, color: theme.accent_color }}
        >
          <Globe size={16} />
          <span>{language === 'en' ? 'عربي' : 'EN'}</span>
        </button>
      </div>
    </header>
  );
}
