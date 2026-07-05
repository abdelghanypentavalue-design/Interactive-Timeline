import { useEffect, useRef, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Play, AlertCircle } from 'lucide-react';
import type { ProjectFull, Theme, Language } from '../../types';
import { getLocalizedField } from '../../types';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import styles from './ExecutiveWelcome.module.css';

interface Props {
  project: ProjectFull;
  theme: Theme;
  language: Language;
  onComplete: () => void;
}

export default function ExecutiveWelcome({ project, theme, language, onComplete }: Props) {
  const settings = project.settings;
  const videoRef = useRef<HTMLVideoElement>(null);
  const [canSkip, setCanSkip] = useState(false);
  const [needsPlay, setNeedsPlay] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const t = (en: string, ar: string) => (language === 'ar' ? ar : en);
  const videoUrl = resolveMediaUrl(settings?.welcome_video_url);
  const title =
    (language === 'ar' ? settings?.welcome_video_title_ar : settings?.welcome_video_title_en) ||
    t('A message from our leadership', 'رسالة من قيادتنا');
  const skipLabel =
    (language === 'ar' ? settings?.welcome_video_skip_ar : settings?.welcome_video_skip_en) ||
    t('Skip', 'تخطي');
  const continueLabel = t('Continue to timeline', 'متابعة إلى الخط الزمني');
  const playLabel = t('Play welcome video', 'تشغيل فيديو الترحيب');

  useEffect(() => {
    const timer = window.setTimeout(() => setCanSkip(true), 3000);
    return () => window.clearTimeout(timer);
  }, []);

  const tryAutoplay = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !videoUrl) return;
    try {
      await video.play();
      setNeedsPlay(false);
    } catch {
      setNeedsPlay(true);
    }
  }, [videoUrl]);

  useEffect(() => {
    setVideoError(false);
    setIsLoading(true);
    setNeedsPlay(false);
    if (!videoUrl) {
      setIsLoading(false);
      setVideoError(true);
      return;
    }
    const video = videoRef.current;
    if (!video) return;
    video.load();
  }, [videoUrl]);

  const handlePlayClick = async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      await video.play();
      setNeedsPlay(false);
    } catch {
      setNeedsPlay(true);
    }
  };

  const finish = () => onComplete();

  if (!videoUrl) {
    return (
      <motion.div
        className={styles.overlay}
        style={{ background: theme.background_color, color: theme.text_color }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <div className={styles.errorBox}>
          <AlertCircle size={32} />
          <p>{t('Welcome video URL is missing.', 'رابط فيديو الترحيب غير موجود.')}</p>
          <button type="button" className={styles.continueBtn} style={{ background: theme.primary_color }} onClick={finish}>
            {continueLabel}
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      className={styles.overlay}
      style={{ background: theme.background_color, color: theme.text_color }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45 }}
    >
      <div className={styles.header}>
        {project.company_logo_url && (
          <img
            src={resolveMediaUrl(project.company_logo_url)}
            alt={project.company_name}
            className={styles.logo}
          />
        )}
        <h2 className={styles.title} style={{ color: theme.accent_color }}>
          {title}
        </h2>
        {project.company_name && <p className={styles.company}>{project.company_name}</p>}
      </div>

      <div className={styles.videoWrap}>
        <video
          ref={videoRef}
          className={styles.video}
          src={videoUrl}
          playsInline
          controls
          preload="auto"
          onLoadedData={() => {
            setIsLoading(false);
            tryAutoplay();
          }}
          onCanPlay={() => setIsLoading(false)}
          onError={() => {
            setIsLoading(false);
            setVideoError(true);
          }}
          onEnded={finish}
        />
        {isLoading && !videoError && <div className={styles.videoOverlay}>{t('Loading video...', 'جاري تحميل الفيديو...')}</div>}
        {videoError && (
          <div className={styles.videoOverlay}>
            <AlertCircle size={28} />
            <p>{t('Could not load video. Check the URL in admin settings.', 'تعذر تحميل الفيديو. تحقق من الرابط في الإعدادات.')}</p>
          </div>
        )}
        {needsPlay && !videoError && (
          <button type="button" className={styles.playOverlay} onClick={handlePlayClick} aria-label={playLabel}>
            <Play size={40} fill="currentColor" />
            <span>{playLabel}</span>
          </button>
        )}
      </div>

      <div className={styles.actions}>
        {canSkip && (
          <button type="button" className={styles.skipBtn} onClick={finish}>
            {skipLabel}
          </button>
        )}
        <button
          type="button"
          className={styles.continueBtn}
          style={{ background: theme.primary_color }}
          onClick={finish}
        >
          {continueLabel}
        </button>
      </div>

      <p className={styles.hint}>{getLocalizedField(project, 'title', language)}</p>
    </motion.div>
  );
}
