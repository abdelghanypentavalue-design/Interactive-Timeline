import { useEffect, useRef, useState } from 'react';
import { Play, Pause } from 'lucide-react';
import WaveSurfer from 'wavesurfer.js';
import styles from './AudioPlayer.module.css';

interface Props {
  url: string;
}

export default function AudioPlayer({ url }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wavesurferRef = useRef<WaveSurfer | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState('0:00');
  const [currentTime, setCurrentTime] = useState('0:00');

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    if (!containerRef.current) return;

    const ws = WaveSurfer.create({
      container: containerRef.current,
      waveColor: 'rgba(255, 255, 255, 0.3)',
      progressColor: 'var(--tl-accent, #9D6FD9)',
      cursorColor: 'transparent',
      barWidth: 3,
      barGap: 2,
      barRadius: 2,
      height: 80,
      url,
    });

    ws.on('play', () => setIsPlaying(true));
    ws.on('pause', () => setIsPlaying(false));
    ws.on('ready', () => setDuration(formatTime(ws.getDuration())));
    ws.on('timeupdate', (time) => setCurrentTime(formatTime(time)));

    wavesurferRef.current = ws;
    return () => ws.destroy();
  }, [url]);

  const togglePlay = () => wavesurferRef.current?.playPause();

  return (
    <div className={styles.player}>
      <button className={styles.playBtn} onClick={togglePlay}>
        {isPlaying ? <Pause size={24} /> : <Play size={24} />}
      </button>
      <div className={styles.waveContainer}>
        <div ref={containerRef} />
        <div className={styles.time}>
          <span>{currentTime}</span>
          <span>{duration}</span>
        </div>
      </div>
    </div>
  );
}
