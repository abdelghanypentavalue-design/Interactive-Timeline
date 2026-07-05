import { useEffect, useState } from 'react';
import type { Theme, Language } from '../../types';
import { api } from '../../lib/api';
import styles from './FeedbackTicker.module.css';

interface Props {
  slug: string;
  theme: Theme;
  language: Language;
}

interface Quote {
  id: string;
  reviewer_name: string;
  comment: string;
}

export default function FeedbackTicker({ slug, theme, language }: Props) {
  const [quotes, setQuotes] = useState<Quote[]>([]);

  useEffect(() => {
    api.public
      .getFeedbackQuotes(slug)
      .then(setQuotes)
      .catch(() => setQuotes([]));
  }, [slug]);

  if (!quotes.length) return null;

  const items = quotes.map((q) =>
    language === 'ar'
      ? `“${q.comment}” — ${q.reviewer_name}`
      : `"${q.comment}" — ${q.reviewer_name}`
  );
  const track = [...items, ...items].join('   •   ');

  return (
    <div
      className={styles.wrap}
      style={{
        borderColor: `${theme.accent_color}33`,
        background: `${theme.background_color}f0`,
        color: theme.text_color,
      }}
      aria-live="polite"
    >
      <span className={styles.label} style={{ color: theme.accent_color }}>
        {language === 'ar' ? 'آراء الزوار' : 'Visitor voices'}
      </span>
      <div className={styles.trackOuter}>
        <div className={styles.track}>{track}</div>
      </div>
    </div>
  );
}
