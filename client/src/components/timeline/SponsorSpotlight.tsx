import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import type { Theme, Language } from '../../types';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import type { SponsorSpotlight } from '../../lib/sponsors';
import styles from './SponsorSpotlight.module.css';

interface Props {
  sponsors: SponsorSpotlight[];
  theme: Theme;
  language: Language;
}

export default function SponsorSpotlight({ sponsors, theme, language }: Props) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (sponsors.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % sponsors.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [sponsors.length]);

  if (!sponsors.length) return null;

  const sponsor = sponsors[index];
  const tagline = language === 'ar' ? sponsor.tagline_ar || sponsor.tagline_en : sponsor.tagline_en;

  const inner = (
    <>
      <img src={resolveMediaUrl(sponsor.logo_url)} alt={sponsor.name} className={styles.logo} />
      <div className={styles.text}>
        <span className={styles.name}>{sponsor.name}</span>
        {tagline && <span className={styles.tagline}>{tagline}</span>}
      </div>
      {sponsor.url && <ExternalLink size={14} className={styles.icon} aria-hidden />}
    </>
  );

  const style = {
    borderColor: `${theme.accent_color}44`,
    background: `${theme.background_color}f2`,
    color: theme.text_color,
  };

  if (sponsor.url) {
    return (
      <a
        href={sponsor.url}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.card}
        style={style}
      >
        {inner}
      </a>
    );
  }

  return (
    <div className={styles.card} style={style}>
      {inner}
    </div>
  );
}
