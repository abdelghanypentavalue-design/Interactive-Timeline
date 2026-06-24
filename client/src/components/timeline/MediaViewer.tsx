import { useState, useRef, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Maximize } from 'lucide-react';
import { useTimelineStore } from '../../stores/timelineStore';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import AudioPlayer from './AudioPlayer';
import PdfViewer from './PdfViewer';
import styles from './MediaViewer.module.css';

export default function MediaViewer() {
  const isOpen = useTimelineStore((s) => s.isMediaViewerOpen);
  const items = useTimelineStore((s) => s.mediaViewerItems);
  const index = useTimelineStore((s) => s.mediaViewerIndex);
  const closeMediaViewer = useTimelineStore((s) => s.closeMediaViewer);
  const setMediaViewerIndex = useTimelineStore((s) => s.setMediaViewerIndex);
  const [zoom, setZoom] = useState(1);
  const videoRef = useRef<HTMLVideoElement>(null);

  const current = items[index];

  useEffect(() => {
    setZoom(1);
    if (videoRef.current) {
      videoRef.current.load();
    }
  }, [index, isOpen]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') closeMediaViewer();
      if (e.key === 'ArrowLeft') setMediaViewerIndex(Math.max(0, index - 1));
      if (e.key === 'ArrowRight') setMediaViewerIndex(Math.min(items.length - 1, index + 1));
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, index, items.length, closeMediaViewer, setMediaViewerIndex]);

  if (!isOpen || !current) return null;

  const toggleFullscreen = () => {
    const el = document.querySelector(`.${styles.viewer}`) as HTMLElement;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      el?.requestFullscreen();
    }
  };

  return (
    <div className={styles.overlay} onClick={closeMediaViewer}>
      <div className={styles.viewer} onClick={(e) => e.stopPropagation()}>
        <div className={styles.toolbar}>
          <span className={styles.counter}>{index + 1} / {items.length}</span>
          <div className={styles.tools}>
            {current.type === 'image' && (
              <>
                <button onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}><ZoomOut size={20} /></button>
                <button onClick={() => setZoom((z) => Math.min(3, z + 0.25))}><ZoomIn size={20} /></button>
              </>
            )}
            <button onClick={toggleFullscreen}><Maximize size={20} /></button>
            <button onClick={closeMediaViewer}><X size={20} /></button>
          </div>
        </div>

        <div className={styles.content}>
          {items.length > 1 && (
            <button
              className={`${styles.navBtn} ${styles.navPrev}`}
              onClick={() => setMediaViewerIndex(index - 1)}
              disabled={index === 0}
            >
              <ChevronLeft size={28} />
            </button>
          )}

          <div className={styles.mediaContainer}>
            {current.type === 'image' && (
              <img
                src={resolveMediaUrl(current.url)}
                alt={current.alt || ''}
                className={styles.image}
                style={{ transform: `scale(${zoom})` }}
                draggable={false}
              />
            )}
            {current.type === 'video' && (
              <video
                ref={videoRef}
                src={resolveMediaUrl(current.url)}
                controls
                autoPlay
                className={styles.video}
                playsInline
              />
            )}
            {current.type === 'pdf' && <PdfViewer url={current.url} />}
            {current.type === 'audio' && <AudioPlayer url={current.url} />}
          </div>

          {items.length > 1 && (
            <button
              className={`${styles.navBtn} ${styles.navNext}`}
              onClick={() => setMediaViewerIndex(index + 1)}
              disabled={index === items.length - 1}
            >
              <ChevronRight size={28} />
            </button>
          )}
        </div>

        {items.length > 1 && current.type === 'image' && (
          <div className={styles.thumbnails}>
            {items.map((item, i) => (
              <button
                key={i}
                className={`${styles.thumb} ${i === index ? styles.activeThumb : ''}`}
                onClick={() => setMediaViewerIndex(i)}
              >
                <img src={resolveMediaUrl(item.url)} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
