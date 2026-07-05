import { useEffect, useState } from 'react';
import type { Theme, Language } from '../../types';
import type { SponsorSpotlight } from '../../lib/sponsors';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import styles from './SponsorInterstitial.module.css';

interface Props {
  sponsors: SponsorSpotlight[];
  theme: Theme;
  language: Language;
  eventIndex: number;
}

export default function SponsorInterstitial({ sponsors, theme, language, eventIndex }: Props) {
  const [visible, setVisible] = useState(false);
  const [sponsor, setSponsor] = useState<SponsorSpotlight | null>(null);

  useEffect(() => {
    if (!sponsors.length || eventIndex < 1 || eventIndex % 3 !== 0) return;
    const s = sponsors[eventIndex % sponsors.length];
    setSponsor(s);
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 3500);
    return () => window.clearTimeout(timer);
  }, [eventIndex, sponsors]);

  if (!visible || !sponsor) return null;

  const tagline = language === 'ar' ? sponsor.tagline_ar || sponsor.tagline_en : sponsor.tagline_en;

  return (
    <div className={styles.overlay}>
      <div className={styles.card} style={{ background: `${theme.background_color}f5`, color: theme.text_color }}>
        <p className={styles.kicker} style={{ color: theme.accent_color }}>
          {language === 'ar' ? 'برعاية' : 'Presented by'}
        </p>
        <img src={resolveMediaUrl(sponsor.logo_url)} alt={sponsor.name} />
        <strong>{sponsor.name}</strong>
        {tagline && <span>{tagline}</span>}
      </div>
    </div>
  );
}
