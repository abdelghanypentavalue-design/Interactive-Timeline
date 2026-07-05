import { useEffect, useState } from 'react';
import { Timer } from 'lucide-react';
import type { Theme, Language } from '../../types';
import styles from './AnniversaryCountdown.module.css';

interface Props {
  targetDate: string;
  label: string;
  theme: Theme;
  language: Language;
}

function daysUntil(isoDate: string): number {
  const target = new Date(isoDate);
  const now = new Date();
  target.setHours(0, 0, 0, 0);
  now.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / 86_400_000);
}

export default function AnniversaryCountdown({ targetDate, label, theme, language }: Props) {
  const [days, setDays] = useState(() => daysUntil(targetDate));

  useEffect(() => {
    const timer = window.setInterval(() => setDays(daysUntil(targetDate)), 60_000);
    return () => window.clearInterval(timer);
  }, [targetDate]);

  if (days < 0) return null;

  const t = (en: string, ar: string) => (language === 'ar' ? ar : en);

  return (
    <div
      className={styles.bar}
      style={{ borderColor: `${theme.accent_color}44`, color: theme.text_color }}
    >
      <Timer size={16} style={{ color: theme.accent_color }} />
      <span>
        {days === 0
          ? t('Today we celebrate!', 'اليوم نحتفل!')
          : t(`${days} days until ${label}`, `${days} يوم حتى ${label}`)}
      </span>
    </div>
  );
}
