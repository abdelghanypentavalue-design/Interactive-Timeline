import { useEffect, useState, useRef } from 'react';
import { ExternalLink, X } from 'lucide-react';
import type { ProjectFull, Theme, Language, TimelineEvent } from '../../types';
import { getLocalizedField } from '../../types';
import { trackTimelineEvent } from '../../lib/analytics';
import styles from './JourneyFinale.module.css';

interface Props {
  project: ProjectFull;
  theme: Theme;
  language: Language;
  events: TimelineEvent[];
  activeEventIndex: number;
  viewMode: string;
}

export default function JourneyFinale({
  project,
  theme,
  language,
  events,
  activeEventIndex,
  viewMode,
}: Props) {
  const [visible, setVisible] = useState(false);
  const shownRef = useRef(false);
  const settings = project.settings;
  const enabled = settings?.finale_enabled !== false;

  useEffect(() => {
    if (!enabled || viewMode !== 'events' || events.length < 2) return;
    if (activeEventIndex !== events.length - 1) return;
    const key = `finale-shown-${project.slug}`;
    if (sessionStorage.getItem(key) === '1' || shownRef.current) return;

    const timer = window.setTimeout(() => {
      shownRef.current = true;
      sessionStorage.setItem(key, '1');
      setVisible(true);
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [enabled, viewMode, events.length, activeEventIndex, project.slug]);

  if (!visible) return null;

  const t = (en: string, ar: string) => (language === 'ar' ? ar : en);
  const title =
    (language === 'ar' ? settings?.finale_title_ar : settings?.finale_title_en) ||
    t('Thank you for exploring our journey', 'شكراً لاستكشاف رحلتنا');
  const message =
    (language === 'ar' ? settings?.finale_message_ar : settings?.finale_message_en) ||
    getLocalizedField(project, 'description', language) ||
    t('We hope you enjoyed this story.', 'نأمل أن تكون قد استمتعت بهذه الرحلة.');
  const ctaLabel =
    (language === 'ar' ? settings?.cta_text_ar : settings?.cta_text_en) ||
    t('Get in touch', 'تواصل معنا');
  const ctaUrl = settings?.cta_enabled ? settings.cta_url : null;
  const leadUrl = settings?.finale_lead_enabled ? settings.finale_lead_url : null;
  const leadLabel =
    (language === 'ar' ? settings?.finale_lead_text_ar : settings?.finale_lead_text_en) ||
    t('Request a demo', 'اطلب عرضاً');

  const dismiss = () => setVisible(false);

  const onCta = () => {
    if (!ctaUrl) return;
    trackTimelineEvent(project.slug, 'cta_click');
    window.open(ctaUrl, '_blank', 'noopener,noreferrer');
  };

  const onLead = () => {
    if (!leadUrl) return;
    trackTimelineEvent(project.slug, 'lead_click');
    window.open(leadUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true">
      <div
        className={styles.card}
        style={{
          background: `${theme.background_color}f5`,
          borderColor: `${theme.accent_color}55`,
          color: theme.text_color,
        }}
      >
        <button type="button" className={styles.close} onClick={dismiss} aria-label="Close">
          <X size={20} />
        </button>
        <p className={styles.kicker} style={{ color: theme.accent_color }}>
          {t('Journey complete', 'اكتملت الرحلة')}
        </p>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.message}>{message}</p>
        {ctaUrl && (
          <button
            type="button"
            className={styles.cta}
            style={{ background: theme.accent_color }}
            onClick={onCta}
          >
            <span>{ctaLabel}</span>
            <ExternalLink size={16} />
          </button>
        )}
        {leadUrl && (
          <button
            type="button"
            className={styles.cta}
            style={{ background: theme.primary_color, marginTop: ctaUrl ? '0.5rem' : undefined }}
            onClick={onLead}
          >
            <span>{leadLabel}</span>
            <ExternalLink size={16} />
          </button>
        )}
        <button type="button" className={styles.dismiss} onClick={dismiss}>
          {t('Continue browsing', 'متابعة التصفح')}
        </button>
      </div>
    </div>
  );
}
