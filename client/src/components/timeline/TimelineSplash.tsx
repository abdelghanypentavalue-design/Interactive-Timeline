import { motion } from 'framer-motion';
import type { ProjectFull, Theme, Language } from '../../types';
import { getLocalizedField } from '../../types';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import { trackTimelineEvent } from '../../lib/analytics';
import styles from './TimelineSplash.module.css';

interface Props {
  project: ProjectFull;
  theme: Theme;
  language: Language;
  onStart: () => void;
}

export default function TimelineSplash({ project, theme, language, onStart }: Props) {
  const settings = project.settings;
  const title =
    (language === 'ar' ? settings?.splash_title_ar : settings?.splash_title_en) ||
    getLocalizedField(project, 'title', language);
  const subtitle =
    (language === 'ar' ? settings?.splash_subtitle_ar : settings?.splash_subtitle_en) ||
    getLocalizedField(project, 'description', language);
  const buttonText =
    (language === 'ar' ? settings?.splash_button_ar : settings?.splash_button_en) ||
    (language === 'ar' ? 'ابدأ الرحلة' : 'Start Journey');

  const cover = settings?.seo_og_image_url
    ? resolveMediaUrl(settings.seo_og_image_url)
    : project.cover_image_url
      ? resolveMediaUrl(project.cover_image_url)
      : null;

  const handleStart = () => {
    trackTimelineEvent(project.slug, 'splash_start');
    onStart();
  };

  return (
    <motion.div
      className={styles.overlay}
      style={{ background: theme.background_color, color: theme.text_color }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      {cover && (
        <div className={styles.coverBg}>
          <img src={cover} alt="" />
          <div className={styles.coverOverlay} style={{ background: `${theme.background_color}cc` }} />
        </div>
      )}

      <div className={styles.content}>
        {project.company_logo_url && (
          <img
            src={resolveMediaUrl(project.company_logo_url)}
            alt={project.company_name}
            className={styles.logo}
          />
        )}
        {project.company_name && project.company_logo_url && (
          <span className={styles.company} style={{ color: theme.accent_color }}>
            {project.company_name}
          </span>
        )}
        {project.company_name && !project.company_logo_url && (
          <span className={styles.company} style={{ color: theme.accent_color }}>
            {project.company_name}
          </span>
        )}
        <h1 className={styles.title}>{title}</h1>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        <button
          type="button"
          className={styles.startBtn}
          style={{ background: theme.primary_color, color: '#fff' }}
          onClick={handleStart}
        >
          {buttonText}
        </button>
      </div>
    </motion.div>
  );
}
