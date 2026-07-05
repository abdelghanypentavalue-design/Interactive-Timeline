import { useRef, useState, useCallback } from 'react';
import type { Theme, Language } from '../../types';
import { bestImageUrl } from '../../lib/mediaUrl';
import type { MediaFile } from '../../types';
import styles from './BeforeAfterSlider.module.css';

interface Props {
  before: MediaFile;
  after: MediaFile;
  theme: Theme;
  language: Language;
}

export default function BeforeAfterSlider({ before, after, theme, language }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(50);
  const dragging = useRef(false);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    setPosition((x / rect.width) * 100);
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    dragging.current = true;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current) return;
    updateFromClientX(e.clientX);
  };

  const onPointerUp = () => {
    dragging.current = false;
  };

  const t = (en: string, ar: string) => (language === 'ar' ? ar : en);

  return (
    <div className={styles.wrap}>
      <div
        ref={containerRef}
        className={styles.slider}
        style={{ borderColor: `${theme.accent_color}33` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <img src={bestImageUrl(after)} alt={t('After', 'بعد')} className={styles.after} draggable={false} />
        <div className={styles.beforeClip} style={{ width: `${position}%` }}>
          <img src={bestImageUrl(before)} alt={t('Before', 'قبل')} className={styles.before} draggable={false} />
        </div>
        <div className={styles.handle} style={{ left: `${position}%`, borderColor: theme.accent_color }}>
          <span style={{ background: theme.accent_color }} />
        </div>
        <span className={styles.labelBefore}>{t('Before', 'قبل')}</span>
        <span className={styles.labelAfter}>{t('After', 'بعد')}</span>
      </div>
    </div>
  );
}
