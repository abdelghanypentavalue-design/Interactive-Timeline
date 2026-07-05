import { useMemo, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search } from 'lucide-react';
import type { ProjectFull, Theme, Language, TimelineEvent, Category, MediaFile } from '../../types';
import { getLocalizedField } from '../../types';
import { bestImageUrl, resolveMediaUrl } from '../../lib/mediaUrl';
import { useTimelineStore } from '../../stores/timelineStore';
import { departmentGroupMatchesQuery } from '../../lib/timelineSearch';
import styles from './DepartmentsShowcase.module.css';

interface Props {
  project: ProjectFull;
  theme: Theme;
  language: Language;
  initialDepartmentId?: string | null;
}

interface DeptGroup {
  category: Category | null;
  events: TimelineEvent[];
}

function deptMediaCount(cat: Category | null) {
  if (!cat) return 0;
  return (cat.images?.length || 0) + (cat.videos?.length || 0);
}

function tileVariant(index: number) {
  const sizes = ['large', 'medium', 'small', 'wide'] as const;
  return {
    size: sizes[index % sizes.length],
    drift: (index % 5) - 2,
    rotate: (index % 3) - 1,
  };
}

export default function DepartmentsShowcase({ project, theme, language, initialDepartmentId }: Props) {
  const openMediaViewer = useTimelineStore((s) => s.openMediaViewer);
  const filterCategoryId = useTimelineStore((s) => s.filterCategoryId);
  const setFilterCategoryId = useTimelineStore((s) => s.setFilterCategoryId);
  const [deptQuery, setDeptQuery] = useState('');

  useEffect(() => {
    if (initialDepartmentId) {
      setFilterCategoryId(initialDepartmentId);
    }
  }, [initialDepartmentId, setFilterCategoryId]);

  const activeDept = filterCategoryId || 'all';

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

  const visibleGroups = useMemo(() => {
    if (activeDept === 'all') return groups;
    return groups.filter((g) => (g.category?.id || 'general') === activeDept);
  }, [activeDept, groups]);

  useEffect(() => {
    if (!filterCategoryId || filterCategoryId === 'general') return;
    const hasDept = groups.some((g) => g.category?.id === filterCategoryId);
    if (!hasDept) {
      setFilterCategoryId('');
    }
  }, [filterCategoryId, groups, setFilterCategoryId]);

  const filteredGroups = useMemo(
    () => visibleGroups.filter((g) => departmentGroupMatchesQuery(g, deptQuery, language)),
    [visibleGroups, deptQuery, language]
  );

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
      <div className={styles.deptSearchWrap}>
        <Search size={16} className={styles.deptSearchIcon} />
        <input
          type="search"
          className={styles.deptSearchInput}
          value={deptQuery}
          onChange={(e) => setDeptQuery(e.target.value)}
          placeholder={
            language === 'ar' ? 'بحث في الأقسام...' : 'Search departments...'
          }
          aria-label={language === 'ar' ? 'بحث في الأقسام' : 'Search departments'}
        />
        {deptQuery && (
          <button type="button" className={styles.deptSearchClear} onClick={() => setDeptQuery('')}>
            ×
          </button>
        )}
      </div>

      <motion.div
        className={styles.tabs}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <button
          type="button"
          className={activeDept === 'all' ? styles.activeTab : ''}
          style={activeDept === 'all' ? { borderColor: theme.accent_color, color: theme.accent_color } : {}}
          onClick={() => setFilterCategoryId('')}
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
              onClick={() => setFilterCategoryId(id)}
            >
              {deptLabel(g)}
            </button>
          );
        })}
      </motion.div>

      {deptQuery && filteredGroups.length === 0 && (
        <p className={styles.noDeptResults}>
          {language === 'ar' ? 'لا توجد أقسام مطابقة' : 'No matching departments'}
        </p>
      )}

      {activeDept !== 'all' && !deptQuery && filteredGroups.length === 0 && (
        <p className={styles.noDeptResults}>
          {language === 'ar' ? 'لا توجد محتويات في هذا القسم' : 'No content in this department'}
        </p>
      )}

      {filteredGroups.map((group, groupIndex) => {
        const deptMedia = [
          ...(group.category?.images || []),
          ...(group.category?.videos || []),
        ];
        const desc = group.category
          ? getLocalizedField(group.category, 'description', language)
          : '';
        const accent = group.category?.color || theme.accent_color;

        return (
          <motion.section
            key={group.category?.id || 'general'}
            className={styles.department}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.5, delay: groupIndex * 0.08 }}
          >
            <header className={styles.deptHeader}>
              <motion.span
                className={styles.deptBadge}
                style={{ background: `${accent}33`, color: accent }}
                initial={{ scale: 0.9 }}
                whileInView={{ scale: 1 }}
                viewport={{ once: true }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
              >
                {deptLabel(group)}
              </motion.span>
              <span className={styles.deptCount}>
                {deptMedia.length > 0 && (
                  <>
                    {deptMedia.length} {language === 'ar' ? 'وسائط' : 'media'}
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

            {desc && (
              <motion.p
                className={styles.deptDesc}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.15 }}
              >
                {desc}
              </motion.p>
            )}

            {deptMedia.length > 0 && (
              <div className={styles.workSection}>
                <motion.h4
                  className={styles.workTitle}
                  style={{ color: accent }}
                  initial={{ opacity: 0, x: -12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                >
                  {language === 'ar' ? 'أعمال الشركة' : 'Company Work'}
                </motion.h4>
                <div className={styles.workMosaic}>
                  {deptMedia.map((m, i) => {
                    const { size, drift, rotate } = tileVariant(i);
                    const floatDuration = 4.5 + (i % 4);
                    const isVideo = m.media_type === 'video';
                    const thumb = isVideo ? null : bestImageUrl(m);

                    return (
                      <motion.button
                        key={m.id}
                        type="button"
                        className={`${styles.workItem} ${styles[size]}`}
                        style={{
                          borderColor: `${accent}44`,
                          marginTop: drift * 5,
                        }}
                        initial={{ opacity: 0, scale: 0.82, rotate: rotate * 2 }}
                        whileInView={{ opacity: 1, scale: 1, rotate }}
                        viewport={{ once: true, margin: '-30px' }}
                        animate={{
                          y: [0, -10 - (i % 3) * 4, 0],
                          boxShadow: [
                            `0 4px 20px ${accent}22`,
                            `0 12px 32px ${accent}44`,
                            `0 4px 20px ${accent}22`,
                          ],
                        }}
                        transition={{
                          opacity: { duration: 0.5, delay: i * 0.07 },
                          scale: { duration: 0.5, delay: i * 0.07, type: 'spring', stiffness: 200 },
                          y: {
                            duration: floatDuration,
                            repeat: Infinity,
                            ease: 'easeInOut',
                            delay: i * 0.25,
                          },
                          boxShadow: {
                            duration: floatDuration,
                            repeat: Infinity,
                            ease: 'easeInOut',
                            delay: i * 0.25,
                          },
                        }}
                        whileHover={{ scale: 1.06, rotate: 0, zIndex: 10 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => openDeptMedia(deptMedia, i, deptLabel(group))}
                      >
                        {isVideo ? (
                          <>
                            <video
                              src={resolveMediaUrl(m.file_url)}
                              poster={m.thumbnail_url ? resolveMediaUrl(m.thumbnail_url) : undefined}
                              muted
                              playsInline
                              preload="auto"
                              className={styles.workVideo}
                              onLoadedMetadata={(e) => {
                                const v = e.currentTarget;
                                if (v.currentTime === 0) v.currentTime = 0.1;
                              }}
                            />
                            <span className={styles.videoOverlay}>
                              <motion.span
                                animate={{ scale: [1, 1.2, 1] }}
                                transition={{ duration: 1.8, repeat: Infinity }}
                              >
                                ▶
                              </motion.span>
                            </span>
                          </>
                        ) : thumb ? (
                          <img src={thumb} alt={m.original_name} loading="lazy" />
                        ) : null}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}

            {group.events.length > 0 && (
              <div className={styles.membersGrid}>
                {group.events.map((event, i) => {
                  const title = getLocalizedField(event, 'title', language);
                  const eventDesc = getLocalizedField(event, 'description', language);
                  const images = event.images || [];
                  const cover = images[0]
                    ? bestImageUrl(images[0])
                    : event.cover_image_url
                      ? resolveMediaUrl(event.cover_image_url)
                      : null;

                  return (
                    <motion.article
                      key={event.id}
                      className={styles.memberCard}
                      style={{ borderColor: `${accent}33` }}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.45, delay: i * 0.06 }}
                      whileHover={{ y: -4, boxShadow: `0 12px 28px ${accent}22` }}
                    >
                      {cover && (
                        <motion.button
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
                          whileHover={{ scale: 1.03 }}
                        >
                          <motion.img
                            src={cover}
                            alt={title}
                            loading="lazy"
                            animate={{ scale: [1, 1.04, 1] }}
                            transition={{ duration: 6 + (i % 3), repeat: Infinity, ease: 'easeInOut' }}
                          />
                          {images.length > 1 && <span className={styles.photoCount}>+{images.length - 1}</span>}
                        </motion.button>
                      )}
                      <div className={styles.memberInfo}>
                        <h3>{title}</h3>
                        {event.year && (
                          <span className={styles.year} style={{ color: accent }}>
                            {event.year}
                          </span>
                        )}
                        {eventDesc && <p>{eventDesc}</p>}
                      </div>
                      {images.length > 1 && (
                        <div className={styles.thumbRow}>
                          {images.slice(0, 4).map((img, ti) => (
                            <motion.button
                              key={img.id}
                              type="button"
                              whileHover={{ scale: 1.1 }}
                              onClick={() =>
                                openMediaViewer(
                                  images.map((im) => ({ url: bestImageUrl(im), type: 'image', alt: title })),
                                  ti
                                )
                              }
                            >
                              <img src={bestImageUrl(img)} alt="" loading="lazy" />
                            </motion.button>
                          ))}
                          {images.length > 4 && <span className={styles.more}>+{images.length - 4}</span>}
                        </div>
                      )}
                    </motion.article>
                  );
                })}
              </div>
            )}
          </motion.section>
        );
      })}
    </div>
  );
}
