import { useState, useEffect, useRef } from 'react';
import { Play, X, Smartphone, Monitor } from 'lucide-react';
import type { ProjectFull, Theme, Language } from '../../types';
import {
  createReelPlayback,
  REEL_MAX_DURATION_MS,
  type ReelOrientation,
} from '../../lib/socialReelExport';
import styles from './InAppAutoReel.module.css';

interface Props {
  project: ProjectFull;
  theme: Theme;
  language: Language;
}

export default function InAppAutoReel({ project, theme, language }: Props) {
  const [open, setOpen] = useState(false);
  const [orientation, setOrientation] = useState<ReelOrientation>('portrait');
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const playbackRef = useRef<{ stop: () => void } | null>(null);

  const t = (en: string, ar: string) => (language === 'ar' ? ar : en);

  useEffect(() => {
    if (!open || !playing) return;

    let cancelled = false;
    setError('');

    createReelPlayback(project, language, {
      orientation,
      accentColor: theme.accent_color,
    })
      .then((playback) => {
        if (cancelled) {
          playback.stop();
          return;
        }
        playbackRef.current = playback;
        const el = containerRef.current;
        if (el) {
          el.innerHTML = '';
          playback.canvas.className = styles.canvas;
          el.appendChild(playback.canvas);
        }
        window.setTimeout(() => {
          playback.stop();
          setPlaying(false);
        }, REEL_MAX_DURATION_MS);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Could not play reel');
        setPlaying(false);
      });

    return () => {
      cancelled = true;
      playbackRef.current?.stop();
      playbackRef.current = null;
    };
  }, [open, playing, orientation, project, language, theme.accent_color]);

  const close = () => {
    playbackRef.current?.stop();
    playbackRef.current = null;
    setOpen(false);
    setPlaying(false);
    setError('');
  };

  return (
    <>
      <button
        type="button"
        className={styles.fab}
        style={{ background: theme.accent_color }}
        onClick={() => setOpen(true)}
        title={t('60s journey reel', 'ملخص الرحلة 60 ثانية')}
      >
        <Play size={18} />
        <span>{t('60s Reel', 'ملخص 60ث')}</span>
      </button>

      {open && (
        <div className={styles.modal} role="dialog" aria-modal="true">
          <div className={styles.panel} style={{ color: theme.text_color }}>
            <div className={styles.header}>
              <h3>{t('Your journey in 60 seconds', 'رحلتك في 60 ثانية')}</h3>
              <button type="button" onClick={close} aria-label="Close">
                <X size={20} />
              </button>
            </div>

            <div className={styles.orientRow}>
              <button
                type="button"
                className={orientation === 'portrait' ? styles.orientActive : styles.orientBtn}
                onClick={() => {
                  setOrientation('portrait');
                  setPlaying(false);
                }}
              >
                <Smartphone size={16} />
                {t('Portrait', 'عمودي')}
              </button>
              <button
                type="button"
                className={orientation === 'landscape' ? styles.orientActive : styles.orientBtn}
                onClick={() => {
                  setOrientation('landscape');
                  setPlaying(false);
                }}
              >
                <Monitor size={16} />
                {t('Landscape', 'أفقي')}
              </button>
            </div>

            <div
              ref={containerRef}
              className={`${styles.stage} ${orientation === 'landscape' ? styles.stageLandscape : styles.stagePortrait}`}
            />

            {error && <p className={styles.error}>{error}</p>}

            {!playing && (
              <button
                type="button"
                className={styles.playBtn}
                style={{ background: theme.primary_color }}
                onClick={() => setPlaying(true)}
              >
                <Play size={18} />
                {t('Play', 'تشغيل')}
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
