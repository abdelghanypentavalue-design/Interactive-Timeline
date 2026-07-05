import { useState, useEffect } from 'react';
import { Image, Video, FileText, Music, Star, Heart } from 'lucide-react';

import type { TimelineEvent, Theme, Language } from '../types';

import { getLocalizedField } from '../types';

import { bestImageUrl } from '../lib/mediaUrl';

import { useTimelineStore } from '../stores/timelineStore';
import { isFavorite, toggleFavorite } from '../lib/timelineEngagement';
import MediaGallery from './timeline/MediaGallery';
import EventShareMenu from './timeline/EventShareMenu';
import VirtualTourButton from './timeline/VirtualTourButton';
import EventAudioStory from './timeline/EventAudioStory';
import BeforeAfterSlider from './timeline/BeforeAfterSlider';
import ImpactStat from './timeline/ImpactStat';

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
  const bumpFavorites = useTimelineStore((s) => s.bumpFavorites);
  const favoritesRevision = useTimelineStore((s) => s.favoritesRevision);
  const slug = window.location.pathname.match(/\/timeline\/([^/]+)/)?.[1] || '';
  const [fav, setFav] = useState(() => isFavorite(slug, event.id));

  useEffect(() => {
    setFav(isFavorite(slug, event.id));
  }, [favoritesRevision, slug, event.id]);

  const title = getLocalizedField(event, 'title', language);

  const description = getLocalizedField(event, 'description', language);

  const images = event.images || [];

  const videos = event.videos || [];

  const beforeMedia = event.compare_enabled
    ? images.find((img) => img.id === event.compare_before_media_id)
    : undefined;
  const afterMedia = event.compare_enabled
    ? images.find((img) => img.id === event.compare_after_media_id)
    : undefined;
  const showCompare = Boolean(beforeMedia && afterMedia);

  const totalMedia =
    images.length +
    (event.videos?.length || 0) +
    (event.documents?.length || 0) +
    (event.audios?.length || 0);

  const toggleFav = () => {
    if (!slug) return;
    toggleFavorite(slug, event.id);
    setFav(isFavorite(slug, event.id));
    bumpFavorites();
  };

  return (

    <article className={`${styles.card} ${styles[layout]} ${compact ? styles.compact : ''}`}>

      {event.is_featured && (

        <div className={styles.featured} style={{ color: theme.accent_color }}>

          <Star size={14} />

          <span>{language === 'ar' ? 'مميز' : 'Featured'}</span>

        </div>

      )}



      {!compact && showCompare && beforeMedia && afterMedia && (
        <BeforeAfterSlider
          before={beforeMedia}
          after={afterMedia}
          theme={theme}
          language={language}
        />
      )}

      {!compact && !showCompare && (images.length > 0 || videos.length > 0) && (

        <MediaGallery images={images} videos={videos} theme={theme} altPrefix={title} eventId={event.id} />

      )}



      <div className={styles.content}>

        {event.year && (

          <span className={styles.year} style={{ color: theme.accent_color }}>

            {event.year}

          </span>

        )}

        {event.stat_value && (
          <ImpactStat
            value={event.stat_value}
            label={
              (language === 'ar' ? event.stat_label_ar : event.stat_label_en) ||
              (language === 'ar' ? 'إنجاز' : 'Impact')
            }
            theme={theme}
            language={language}
          />
        )}



        <div className={styles.titleRow}>
          <h2 className={styles.title}>{title}</h2>
          {!compact && (
            <div className={styles.titleActions} onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className={styles.favBtn}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFav();
                }}
                title={language === 'ar' ? 'إضافة للمفضلة' : 'Add to favorites'}
                style={{ borderColor: `${theme.accent_color}44`, color: fav ? theme.accent_color : theme.text_color }}
              >
                <Heart size={16} fill={fav ? 'currentColor' : 'none'} />
              </button>
              <EventShareMenu
                slug={slug}
                eventId={event.id}
                eventTitle={title}
                theme={theme}
                language={language}
              />
            </div>
          )}
        </div>



        {description && (

          <p className={styles.description}>{description}</p>

        )}

        {event.virtual_tour_url && !compact && (
          <VirtualTourButton
            url={event.virtual_tour_url}
            theme={theme}
            language={language}
          />
        )}

        {event.audio_story_url && !compact && (
          <EventAudioStory
            url={event.audio_story_url}
            theme={theme}
            language={language}
          />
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


