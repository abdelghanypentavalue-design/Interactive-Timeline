import { useEffect, useState, useRef } from 'react';
import type { Theme, Language } from '../../types';
import styles from './ImpactStat.module.css';

interface Props {
  value: string;
  label: string;
  theme: Theme;
  language: Language;
}

function parseNumeric(value: string): { num: number; prefix: string; suffix: string } | null {
  const match = value.trim().match(/^([^0-9]*)([0-9]+(?:\.[0-9]+)?)(.*)$/);
  if (!match) return null;
  return { prefix: match[1], num: parseFloat(match[2]), suffix: match[3] };
}

export default function ImpactStat({ value, label, theme, language }: Props) {
  const [display, setDisplay] = useState(value);
  const parsed = parseNumeric(value);
  const ran = useRef(false);

  useEffect(() => {
    if (!parsed || ran.current) return;
    ran.current = true;
    const { prefix, num, suffix } = parsed;
    const duration = 1200;
    const start = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 3;
      const current = num * eased;
      const shown = Number.isInteger(num) ? Math.round(current) : Math.round(current * 10) / 10;
      setDisplay(`${prefix}${shown}${suffix}`);
      if (t < 1) requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  }, [parsed, value]);

  return (
    <div
      className={styles.stat}
      style={{ borderColor: `${theme.accent_color}44`, background: `${theme.accent_color}12` }}
      dir={language === 'ar' ? 'rtl' : 'ltr'}
    >
      <span className={styles.value} style={{ color: theme.accent_color }}>
        {display}
      </span>
      <span className={styles.label}>{label}</span>
    </div>
  );
}
