import { ExternalLink } from 'lucide-react';
import type { ProjectFull, Theme, Language } from '../../types';
import { trackTimelineEvent } from '../../lib/analytics';
import styles from './TimelineCTA.module.css';

interface Props {
  project: ProjectFull;
  theme: Theme;
  language: Language;
}

export default function TimelineCTA({ project, theme, language }: Props) {
  const settings = project.settings;
  if (!settings?.cta_enabled || !settings.cta_url) return null;

  const label =
    (language === 'ar' ? settings.cta_text_ar : settings.cta_text_en) ||
    (language === 'ar' ? 'تواصل معنا' : 'Contact Us');

  const handleClick = () => {
    trackTimelineEvent(project.slug, 'cta_click');
    window.open(settings.cta_url!, '_blank', 'noopener,noreferrer');
  };

  return (
    <button
      type="button"
      className={styles.cta}
      style={{ background: theme.accent_color, color: '#fff' }}
      onClick={handleClick}
    >
      <span>{label}</span>
      <ExternalLink size={16} />
    </button>
  );
}
