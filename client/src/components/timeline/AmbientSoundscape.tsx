import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import type { ProjectFull, Theme, Language } from '../../types';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import styles from './AmbientSoundscape.module.css';

interface Props {
  project: ProjectFull;
  theme: Theme;
  language: Language;
}

export default function AmbientSoundscape({ project, theme, language }: Props) {
  const settings = project.settings;
  const url = settings?.soundscape_url;
  const enabled = Boolean(settings?.soundscapes_enabled && url);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    return () => audioRef.current?.pause();
  }, []);

  if (!enabled || !url) return null;

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      try {
        audio.volume = 0.35;
        await audio.play();
        setPlaying(true);
      } catch {
        /* autoplay blocked */
      }
    }
  };

  const label = language === 'ar' ? 'الموسيقى المحيطة' : 'Ambient sound';

  return (
    <>
      <audio ref={audioRef} src={resolveMediaUrl(url)} loop preload="none" />
      <button
        type="button"
        className={styles.btn}
        style={{ borderColor: `${theme.accent_color}44`, color: theme.text_color }}
        onClick={toggle}
        aria-label={label}
        title={label}
      >
        {playing ? <Volume2 size={18} /> : <VolumeX size={18} />}
      </button>
    </>
  );
}
