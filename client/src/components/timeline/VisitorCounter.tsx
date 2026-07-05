import { useEffect, useState, useRef } from 'react';
import { Users } from 'lucide-react';
import type { ProjectFull, Theme, Language } from '../../types';
import { api } from '../../lib/api';
import { parseSponsors } from '../../lib/sponsors';
import styles from './VisitorCounter.module.css';

interface Props {
  slug: string;
  project: ProjectFull;
  theme: Theme;
  language: Language;
}

function formatCount(n: number, lang: Language): string {
  return n.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US');
}

export default function VisitorCounter({ slug, project, theme, language }: Props) {
  const settings = project.settings;
  const enabled = settings?.visitor_counter_enabled;
  const context =
    (language === 'ar' ? settings?.visitor_counter_context_ar : settings?.visitor_counter_context_en) ||
    '';
  const offset = settings?.visitor_counter_offset ?? 0;
  const sponsors = parseSponsors(settings);
  const sponsorName =
    settings?.sponsor_counter_enabled && sponsors[0] ? sponsors[0].name : null;
  const [liveCount, setLiveCount] = useState<number | null>(null);
  const mountedRef = useRef(true);

  const t = (en: string, ar: string) => (language === 'ar' ? ar : en);

  useEffect(() => {
    if (!enabled) return;
    mountedRef.current = true;

    const fetchCount = async () => {
      try {
        const data = await api.public.getVisitorCount(slug);
        if (mountedRef.current) setLiveCount(data.count);
      } catch {
        if (mountedRef.current && liveCount === null) setLiveCount(0);
      }
    };

    fetchCount();
    const delayed = window.setTimeout(fetchCount, 1500);
    const timer = window.setInterval(fetchCount, 45000);
    return () => {
      mountedRef.current = false;
      window.clearTimeout(delayed);
      window.clearInterval(timer);
    };
  }, [slug, enabled]);

  if (!enabled) return null;

  const total = (liveCount ?? 0) + offset;
  if (liveCount === null && offset === 0) return null;

  const label = context
    ? t(
        `${formatCount(total, language)} visitors explored this story ${context}`,
        `${formatCount(total, language)} زائر استكشف هذه القصة ${context}`
      )
    : t(
        `${formatCount(total, language)} visitors explored this story`,
        `${formatCount(total, language)} زائر استكشف هذه القصة`
      );

  return (
    <div
      className={styles.bar}
      style={{
        borderColor: `${theme.accent_color}44`,
        background: `${theme.background_color}ee`,
        color: theme.text_color,
      }}
      role="status"
      aria-live="polite"
    >
      <Users size={15} style={{ color: theme.accent_color }} aria-hidden />
      <span>{label}</span>
      {sponsorName && (
        <span className={styles.sponsor}>
          {t(`Presented by ${sponsorName}`, `برعاية ${sponsorName}`)}
        </span>
      )}
    </div>
  );
}
