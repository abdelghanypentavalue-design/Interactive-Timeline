import { useState } from 'react';
import type { ProjectFull, Theme, Language } from '../../types';
import { getLocalizedField } from '../../types';
import {
  parseAudiencePaths,
  saveAudiencePathId,
  markWelcomeCardDone,
  type AudiencePath,
} from '../../lib/audiencePaths';
import styles from './PersonalWelcomeCard.module.css';

interface Props {
  project: ProjectFull;
  theme: Theme;
  language: Language;
  visitorName?: string | null;
  onStart: (path: AudiencePath | null) => void;
}

export default function PersonalWelcomeCard({
  project,
  theme,
  language,
  visitorName,
  onStart,
}: Props) {
  const [selectedPath, setSelectedPath] = useState<AudiencePath | null>(null);
  const paths = parseAudiencePaths(project.settings);
  const showPaths = project.settings?.audience_paths_enabled;
  const name = visitorName?.trim() || null;
  const title = getLocalizedField(project, 'title', language);

  const t = (en: string, ar: string) => (language === 'ar' ? ar : en);

  const headline = name
    ? t(`Welcome, ${name}`, `أهلاً ${name}`)
    : t('Welcome to our story', 'أهلاً بك في قصتنا');

  const sub = name
    ? t(
        `Explore ${project.company_name || title} — curated for you.`,
        `استكشف ${project.company_name || title} — رحلة مخصصة لك.`
      )
    : t(
        `Discover the journey of ${project.company_name || title}.`,
        `اكتشف رحلة ${project.company_name || title}.`
      );

  const begin = () => {
    if (selectedPath) saveAudiencePathId(project.slug, selectedPath.id);
    markWelcomeCardDone(project.slug);
    onStart(selectedPath);
  };

  return (
    <div className={styles.overlay} style={{ background: `${theme.background_color}f2` }}>
      <div
        className={styles.card}
        style={{
          borderColor: `${theme.accent_color}44`,
          color: theme.text_color,
        }}
      >
        {project.company_logo_url && (
          <img src={project.company_logo_url} alt="" className={styles.logo} />
        )}
        <p className={styles.kicker} style={{ color: theme.accent_color }}>
          {t('Personal welcome', 'ترحيب شخصي')}
        </p>
        <h1 className={styles.title}>{headline}</h1>
        <p className={styles.sub}>{sub}</p>

        {showPaths && (
          <div className={styles.paths}>
            <p className={styles.pathsLabel}>{t('Choose your path', 'اختر مسارك')}</p>
            <div className={styles.pathGrid}>
              {paths.map((path) => (
                <button
                  key={path.id}
                  type="button"
                  className={selectedPath?.id === path.id ? styles.pathActive : styles.pathBtn}
                  style={{
                    borderColor:
                      selectedPath?.id === path.id ? theme.accent_color : `${theme.accent_color}33`,
                    color: theme.text_color,
                  }}
                  onClick={() => setSelectedPath(path)}
                >
                  {language === 'ar' ? path.label_ar || path.label_en : path.label_en}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          className={styles.cta}
          style={{ background: theme.accent_color }}
          onClick={begin}
        >
          {t('Start my tour', 'ابدأ جولتي')}
        </button>
      </div>
    </div>
  );
}
