import { Filter, X } from 'lucide-react';
import type { ProjectFull, Theme, Language } from '../../types';
import { useTimelineStore } from '../../stores/timelineStore';
import styles from './TimelineFilters.module.css';

interface Props {
  project: ProjectFull;
  theme: Theme;
  language: Language;
  resultCount: number;
  totalCount: number;
}

export default function TimelineFilters({ project, theme, language, resultCount, totalCount }: Props) {
  const filterYear = useTimelineStore((s) => s.filterYear);
  const filterCategoryId = useTimelineStore((s) => s.filterCategoryId);
  const filterTagId = useTimelineStore((s) => s.filterTagId);
  const setFilterYear = useTimelineStore((s) => s.setFilterYear);
  const setFilterCategoryId = useTimelineStore((s) => s.setFilterCategoryId);
  const setFilterTagId = useTimelineStore((s) => s.setFilterTagId);
  const clearFilters = useTimelineStore((s) => s.clearFilters);

  const years = Array.from(
    new Set((project.events || []).map((e) => e.year).filter((y): y is number => y != null))
  ).sort((a, b) => b - a);

  const categories = project.categories || [];
  const tags = project.tags || [];
  const hasFilters = years.length > 0 || categories.length > 0 || tags.length > 0;
  const active = filterYear || filterCategoryId || filterTagId;

  if (!hasFilters) return null;

  const t = (en: string, ar: string) => (language === 'ar' ? ar : en);

  return (
    <div className={styles.bar} style={{ borderColor: `${theme.accent_color}33` }}>
      <span className={styles.label}>
        <Filter size={14} />
        {t('Filter', 'تصفية')}
      </span>

      {years.length > 0 && (
        <select
          className={styles.select}
          value={filterYear}
          onChange={(e) => setFilterYear(e.target.value)}
          style={{ borderColor: `${theme.accent_color}44` }}
          aria-label={t('Filter by year', 'تصفية حسب السنة')}
        >
          <option value="">{t('All years', 'كل السنوات')}</option>
          {years.map((y) => (
            <option key={y} value={String(y)}>
              {y}
            </option>
          ))}
        </select>
      )}

      {categories.length > 0 && (
        <select
          className={styles.select}
          value={filterCategoryId}
          onChange={(e) => setFilterCategoryId(e.target.value)}
          style={{ borderColor: `${theme.accent_color}44` }}
          aria-label={t('Filter by department', 'تصفية حسب القسم')}
        >
          <option value="">{t('All departments', 'كل الأقسام')}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {language === 'ar' ? c.name_ar || c.name_en : c.name_en}
            </option>
          ))}
        </select>
      )}

      {tags.length > 0 && (
        <select
          className={styles.select}
          value={filterTagId}
          onChange={(e) => setFilterTagId(e.target.value)}
          style={{ borderColor: `${theme.accent_color}44` }}
          aria-label={t('Filter by tag', 'تصفية حسب الوسم')}
        >
          <option value="">{t('All tags', 'كل الوسوم')}</option>
          {tags.map((tag) => (
            <option key={tag.id} value={tag.id}>
              {language === 'ar' ? tag.name_ar || tag.name_en : tag.name_en}
            </option>
          ))}
        </select>
      )}

      <span className={styles.count} style={{ color: theme.accent_color }}>
        {resultCount} / {totalCount}
      </span>

      {active && (
        <button type="button" className={styles.clearBtn} onClick={clearFilters}>
          <X size={14} />
          {t('Clear', 'مسح')}
        </button>
      )}
    </div>
  );
}
