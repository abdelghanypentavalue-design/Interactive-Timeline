import { useMemo, useState } from 'react';
import type { ProjectFull, Theme, Language, TimelineEvent, Category, MediaFile } from '../../types';
import { getLocalizedField } from '../../types';
import { bestImageUrl, resolveMediaUrl } from '../../lib/mediaUrl';
import { useTimelineStore } from '../../stores/timelineStore';
import styles from './DepartmentsShowcase.module.css';

interface Props {
  project: ProjectFull;
  theme: Theme;
  language: Language;
}

interface DeptGroup {
  category: Category | null;
  events: TimelineEvent[];
}

function deptMediaCount(cat: Category | null) {
  if (!cat) return 0;
  return (cat.images?.length || 0) + (cat.videos?.length || 0);
}

export default function DepartmentsShowcase({ project, theme, language }: Props) {
  const openMediaViewer = useTimelineStore((s) => s.openMediaViewer);
  const [activeDept, setActiveDept] = useState<string | 'all'>('all');

  const groups = useMemo(() => {
    const events = project.events || [];
    const categories = project.categories || [];
    const map = new Map<string, DeptGroup>();

    for (const cat of categories) {
      map.set(cat.id, { category: cat, events: [] });
    }

    const uncategorized: TimelineEvent[] = [];
    for (const event of events) {
      if (event.category_id && map.has(event.category_id)) {
        map.get(event.category_id)!.events.push(event);
      } else {
        uncategorized.push(event);
      }
    }

    const result: DeptGroup[] = Array.from(map.values()).filter(
      (g) => g.events.length > 0 || deptMediaCount(g.category) > 0
    );
    if (uncategorized.length > 0) {
      result.push({ category: null, events: uncategorized });
    }
    return result;
  }, [project.events, project.categories]);

  if (groups.length === 0) {
    return (
      <div className={styles.empty}>
        <p>
          {language === 'ar'
            ? 'لا توجد أقسام بعد. أضف أقساماً ووسائط من لوحة التحكم.'
            : 'No departments yet. Add departments and media from the admin dashboard.'}
        </p>
      </div>
    );
  }

  const visibleGroups =
    activeDept === 'all' ? groups : groups.filter((g) => (g.category?.id || 'general') === activeDept);

  const deptLabel = (g: DeptGroup) =>
    g.category
      ? language === 'ar'
        ? g.category.name_ar || g.category.name_en
        : g.category.name_en
      : language === 'ar'
        ? 'عام'
        : 'General';

  const openDeptMedia = (media: MediaFile[], index: number, alt: string) => {
    openMediaViewer(
      media.map((m) => ({
        url: m.media_type === 'image' ? bestImageUrl(m) : resolveMediaUrl(m.file_url),
        type: m.media_type,
        alt,
      })),
      index
    );
  };

  return (
    <div className={styles.showcase}>
      <div className={styles.tabs}>
        <button
          type="button"
          className={activeDept === 'all' ? styles.activeTab : ''}
          style={activeDept === 'all' ? { borderColor: theme.accent_color, color: theme.accent_color } : {}}
          onClick={() => setActiveDept('all')}
        >
          {language === 'ar' ? 'جميع الأقسام' : 'All Departments'}
        </button>
        {groups.map((g) => {
          const id = g.category?.id || 'general';
          return (
            <button
              key={id}
              type="button"
              className={activeDept === id ? styles.activeTab : ''}
              style={
                activeDept === id
                  ? { borderColor: g.category?.color || theme.accent_color, color: g.category?.color || theme.accent_color }
                  : {}
              }
              onClick={() => setActiveDept(id)}
            >
              {deptLabel(g)}
            </button>
          );
        })}
      </div>

      {visibleGroups.map((group) => {
        const deptMedia = [
          ...(group.category?.images || []),
          ...(group.category?.videos || []),
        ];
        const desc = group.category
          ? getLocalizedField(group.category, 'description', language)
          : '';

        return (
          <section key={group.category?.id || 'general'} className={styles.department}>
            <header className={styles.deptHeader}>
              <span
                className={styles.deptBadge}
                style={{
                  background: `${group.category?.color || theme.accent_color}33`,
                  color: group.category?.color || theme.accent_color,
                }}
              >
                {deptLabel(group)}
              </span>
              <span className={styles.deptCount}>
                {deptMedia.length > 0 && (
                  <>
                    {deptMedia.length} {language === 'ar' ? 'وسائط' : deptMedia.length === 1 ? 'media' : 'media'}
                    {group.events.length > 0 && ' · '}
                  </>
                )}
                {group.events.length > 0 && (
                  <>
                    {group.events.length}{' '}
                    {language === 'ar' ? 'عنصر' : group.events.length === 1 ? 'entry' : 'entries'}
                  </>
                )}
              </span>
            </header>

            {desc && <p className={styles.deptDesc}>{desc}</p>}

            {deptMedia.length > 0 && (
              <div className={styles.workSection}>
                <h4 className={styles.workTitle}>
                  {language === 'ar' ? 'أعمال الشركة' : 'Company Work'}
                </h4>
                <div className={styles.workGrid}>
                  {deptMedia.map((m, i) => (
                    <button
                      key={m.id}
                      type="button"
                      className={styles.workItem}
                      onClick={() => openDeptMedia(deptMedia, i, deptLabel(group))}
                    >
                      {m.media_type === 'image' ? (
                        <img src={bestImageUrl(m)} alt={m.original_name} loading="lazy" />
                      ) : (
                        <span className={styles.videoThumb}>
                          <span className={styles.playIcon}>▶</span>
                          {m.original_name}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {group.events.length > 0 && (
              <div className={styles.membersGrid}>
                {group.events.map((event) => {
                  const title = getLocalizedField(event, 'title', language);
                  const eventDesc = getLocalizedField(event, 'description', language);
                  const images = event.images || [];
                  const cover = images[0]
                    ? bestImageUrl(images[0])
                    : event.cover_image_url
                      ? resolveMediaUrl(event.cover_image_url)
                      : null;

                  return (
                    <article key={event.id} className={styles.memberCard} style={{ borderColor: `${theme.accent_color}22` }}>
                      {cover && (
                        <button
                          type="button"
                          className={styles.memberPhoto}
                          onClick={() => {
                            if (images.length) {
                              openMediaViewer(
                                images.map((img) => ({ url: bestImageUrl(img), type: 'image', alt: title })),
                                0
                              );
                            }
                          }}
                        >
                          <img src={cover} alt={title} loading="lazy" />
                          {images.length > 1 && <span className={styles.photoCount}>+{images.length - 1}</span>}
                        </button>
                      )}
                      <div className={styles.memberInfo}>
                        <h3>{title}</h3>
                        {event.year && (
                          <span className={styles.year} style={{ color: theme.accent_color }}>
                            {event.year}
                          </span>
                        )}
                        {eventDesc && <p>{eventDesc}</p>}
                      </div>
                      {images.length > 1 && (
                        <div className={styles.thumbRow}>
                          {images.slice(0, 4).map((img, i) => (
                            <button
                              key={img.id}
                              type="button"
                              onClick={() =>
                                openMediaViewer(
                                  images.map((im) => ({ url: bestImageUrl(im), type: 'image', alt: title })),
                                  i
                                )
                              }
                            >
                              <img src={bestImageUrl(img)} alt="" loading="lazy" />
                            </button>
                          ))}
                          {images.length > 4 && <span className={styles.more}>+{images.length - 4}</span>}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
