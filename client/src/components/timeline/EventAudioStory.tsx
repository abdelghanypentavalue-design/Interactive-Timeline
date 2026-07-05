import { useRef, useState } from 'react';
import { Headphones, Pause } from 'lucide-react';
import type { Theme, Language } from '../../types';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import styles from './EventAudioStory.module.css';

interface Props {
  url: string;
  theme: Theme;
  language: Language;
}

export default function EventAudioStory({ url, theme, language }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  const label = language === 'ar' ? 'استمع للقصة' : 'Listen to story';

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      try {
        await audio.play();
        setPlaying(true);
      } catch {
        /* autoplay blocked */
      }
    }
  };

  return (
    <>
      <audio
        ref={audioRef}
        src={resolveMediaUrl(url)}
        preload="none"
        onEnded={() => setPlaying(false)}
      />
      <button
        type="button"
        className={styles.btn}
        style={{ borderColor: `${theme.accent_color}55`, color: theme.accent_color }}
        onClick={(e) => {
          e.stopPropagation();
          toggle();
        }}
      >
        {playing ? <Pause size={16} /> : <Headphones size={16} />}
        <span>{label}</span>
      </button>
    </>
  );
}
