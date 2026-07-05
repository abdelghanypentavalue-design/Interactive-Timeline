import type { MediaFile, Theme } from '../../types';
import { bestImageUrl, resolveMediaUrl } from '../../lib/mediaUrl';
import { useTimelineStore } from '../../stores/timelineStore';
import styles from './MediaGallery.module.css';

interface Props {
  images?: MediaFile[];
  videos?: MediaFile[];
  theme: Theme;
  altPrefix?: string;
  eventId?: string;
}

export default function MediaGallery({ images = [], videos = [], theme, altPrefix = '', eventId }: Props) {
  const openMediaViewer = useTimelineStore((s) => s.openMediaViewer);

  if (images.length === 0 && videos.length === 0) return null;

  const openImageAt = (index: number) => {
    const media = images[index];
    openMediaViewer(
      images.map((img) => ({
        url: bestImageUrl(img),
        type: 'image',
        alt: img.original_name,
        mediaId: img.id,
        clientDownloadable: Boolean(img.client_downloadable),
        downloadName: img.original_name,
      })),
      index,
      eventId ? { eventId, mediaId: media?.id } : undefined
    );
  };

  const openVideoAt = (index: number) => {
    const media = videos[index];
    openMediaViewer(
      videos.map((v) => ({
        url: bestImageUrl(v),
        type: 'video',
        mediaId: v.id,
        clientDownloadable: Boolean(v.client_downloadable),
        downloadName: v.original_name,
      })),
      index,
      eventId ? { eventId, mediaId: media?.id } : undefined
    );
  };

  return (
    <div className={styles.gallery}>
      {images.length > 0 && (
        <div className={styles.section}>
          <div className={styles.imageGrid}>
            {images.map((img, i) => (
              <button
                key={img.id}
                type="button"
                className={styles.imageItem}
                onClick={() => openImageAt(i)}
                style={{ borderColor: `${theme.accent_color}33` }}
              >
                <img
                  src={bestImageUrl(img)}
                  alt={img.alt_en || img.original_name || altPrefix}
                  loading="lazy"
                  className={styles.image}
                />
                {img.original_name && (
                  <span className={styles.caption}>{img.original_name.replace(/\.[^.]+$/, '')}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {videos.length > 0 && (
        <div className={styles.section}>
          <div className={styles.videoGrid}>
            {videos.map((video, i) => (
              <div key={video.id} className={styles.videoItem} style={{ borderColor: `${theme.accent_color}33` }}>
                <video
                  src={resolveMediaUrl(video.file_url)}
                  controls
                  playsInline
                  preload="metadata"
                  className={styles.video}
                />
                <button
                  type="button"
                  className={styles.fullscreenBtn}
                  style={{ color: theme.accent_color }}
                  onClick={() => openVideoAt(i)}
                >
                  Fullscreen
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
