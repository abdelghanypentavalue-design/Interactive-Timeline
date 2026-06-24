import { Image, Video, FileText, Music, Star } from 'lucide-react';

import type { TimelineEvent, Theme, Language } from '../types';

import { getLocalizedField } from '../types';

import { bestImageUrl } from '../lib/mediaUrl';

import { useTimelineStore } from '../stores/timelineStore';
import MediaGallery from './timeline/MediaGallery';

import styles from './EventCard.module.css';



interface Props {

  event: TimelineEvent;

  theme: Theme;

  language: Language;

  layout?: string;

  compact?: boolean;

}



export default function EventCard({ event, theme, language, layout = 'default', compact = false }: Props) {

  const openMediaViewer = useTimelineStore((s) => s.openMediaViewer);

  const title = getLocalizedField(event, 'title', language);

  const description = getLocalizedField(event, 'description', language);

  const images = event.images || [];

  const videos = event.videos || [];



  const totalMedia =

    images.length +

    (event.videos?.length || 0) +

    (event.documents?.length || 0) +

    (event.audios?.length || 0);



  return (

    <article className={`${styles.card} ${styles[layout]} ${compact ? styles.compact : ''}`}>

      {event.is_featured && (

        <div className={styles.featured} style={{ color: theme.accent_color }}>

          <Star size={14} />

          <span>{language === 'ar' ? 'مميز' : 'Featured'}</span>

        </div>

      )}



      {!compact && (images.length > 0 || videos.length > 0) && (

        <MediaGallery images={images} videos={videos} theme={theme} altPrefix={title} />

      )}



      <div className={styles.content}>

        {event.year && (

          <span className={styles.year} style={{ color: theme.accent_color }}>

            {event.year}

          </span>

        )}



        <h2 className={styles.title}>{title}</h2>



        {description && (

          <p className={styles.description}>{description}</p>

        )}



        {event.category && (

          <span

            className={styles.category}

            style={{ background: `${event.category.color || theme.secondary_color}33`, color: event.category.color }}

          >

            {language === 'ar' ? event.category.name_ar || event.category.name_en : event.category.name_en}

          </span>

        )}



        {event.tags && event.tags.length > 0 && (

          <div className={styles.tags}>

            {event.tags.map((tag) => (

              <span key={tag.id} className={styles.tag} style={{ borderColor: `${theme.accent_color}44` }}>

                {language === 'ar' ? tag.name_ar || tag.name_en : tag.name_en}

              </span>

            ))}

          </div>

        )}



        {compact && totalMedia > 0 && (

          <div className={styles.mediaBar}>

            {images.length > 0 && (

              <button

                className={styles.mediaBtn}

                onClick={() =>

                  openMediaViewer(images.map((img) => ({

                    url: bestImageUrl(img),

                    type: 'image',

                    alt: title,

                  })))

                }

                style={{ color: theme.accent_color }}

              >

                <Image size={16} />

                <span>{images.length}</span>

              </button>

            )}

            {event.videos && event.videos.length > 0 && (

              <button

                className={styles.mediaBtn}

                onClick={() => openMediaViewer(event.videos!.map((v) => ({ url: v.file_url, type: 'video' })))}

                style={{ color: theme.accent_color }}

              >

                <Video size={16} />

                <span>{event.videos.length}</span>

              </button>

            )}

            {event.documents && event.documents.length > 0 && (

              <button

                className={styles.mediaBtn}

                onClick={() => openMediaViewer(event.documents!.map((d) => ({ url: d.file_url, type: 'pdf' })))}

                style={{ color: theme.accent_color }}

              >

                <FileText size={16} />

                <span>{event.documents.length}</span>

              </button>

            )}

            {event.audios && event.audios.length > 0 && (

              <button

                className={styles.mediaBtn}

                onClick={() => openMediaViewer(event.audios!.map((a) => ({ url: a.file_url, type: 'audio' })))}

                style={{ color: theme.accent_color }}

              >

                <Music size={16} />

                <span>{event.audios.length}</span>

              </button>

            )}

          </div>

        )}

      </div>

    </article>

  );

}


