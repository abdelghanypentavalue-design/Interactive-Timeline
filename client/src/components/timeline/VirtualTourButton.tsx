import { Globe } from 'lucide-react';
import type { Theme, Language } from '../../types';
import styles from './VirtualTourButton.module.css';

interface Props {
  url: string;
  theme: Theme;
  language: Language;
}

export default function VirtualTourButton({ url, theme, language }: Props) {
  const label = language === 'ar' ? 'جولة افتراضية 360°' : '360° Virtual tour';

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={styles.btn}
      style={{ borderColor: `${theme.accent_color}55`, color: theme.accent_color }}
    >
      <Globe size={16} />
      <span>{label}</span>
    </a>
  );
}
