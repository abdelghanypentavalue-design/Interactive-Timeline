import { useState, useEffect, useRef } from 'react';
import { Search, X, Building2, CalendarDays } from 'lucide-react';
import type { ProjectFull, TimelineEvent, Category } from '../../types';
import { getLocalizedField } from '../../types';
import { useTimelineStore } from '../../stores/timelineStore';
import { api } from '../../lib/api';
import { searchTimelineLocal } from '../../lib/timelineSearch';
import styles from './TimelineSearch.module.css';

interface Props {
  slug: string;
  project: ProjectFull;
  events: TimelineEvent[];
}

export default function TimelineSearch({ slug, project, events }: Props) {
  const isOpen = useTimelineStore((s) => s.isSearchOpen);
  const viewMode = useTimelineStore((s) => s.viewMode);
  const setSearchOpen = useTimelineStore((s) => s.setSearchOpen);
  const setActiveEvent = useTimelineStore((s) => s.setActiveEvent);
  const setViewMode = useTimelineStore((s) => s.setViewMode);
  const setFilterCategoryId = useTimelineStore((s) => s.setFilterCategoryId);
  const language = useTimelineStore((s) => s.language);
  const [query, setQuery] = useState('');
  const [eventResults, setEventResults] = useState<TimelineEvent[]>([]);
  const [deptResults, setDeptResults] = useState<Category[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const t = (en: string, ar: string) => (language === 'ar' ? ar : en);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setEventResults([]);
      setDeptResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const data = await api.public.search(slug, query, language);
        setEventResults(data.events);
        setDeptResults(data.departments);
      } catch {
        const local = searchTimelineLocal(project, query, language);
        setEventResults(local.events);
        setDeptResults(local.departments);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query, slug, language, project]);

  const handleSelectEvent = (event: TimelineEvent) => {
    const index = events.findIndex((e) => e.id === event.id);
    if (index >= 0) {
      setViewMode('events');
      setActiveEvent(index);
    }
    setSearchOpen(false);
    setQuery('');
  };

  const handleSelectDepartment = (category: Category) => {
    setViewMode('departments');
    setFilterCategoryId(category.id);
    setSearchOpen(false);
    setQuery('');
  };

  const hasResults = eventResults.length > 0 || deptResults.length > 0;
  const placeholder =
    viewMode === 'departments'
      ? t('Search departments and events...', 'بحث في الأقسام والأحداث...')
      : t('Search timeline, departments, events...', 'بحث في الخط الزمني والأقسام...');

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={() => setSearchOpen(false)}>
      <div className={styles.panel} onClick={(e) => e.stopPropagation()}>
        <div className={styles.searchBar}>
          <Search size={20} className={styles.searchIcon} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            className={styles.input}
          />
          <button onClick={() => setSearchOpen(false)} className={styles.closeBtn}>
            <X size={20} />
          </button>
        </div>
        <div className={styles.results}>
          {!hasResults && query && (
            <p className={styles.noResults}>{t('No results found', 'لا توجد نتائج')}</p>
          )}

          {deptResults.length > 0 && (
            <div className={styles.section}>
              <p className={styles.sectionLabel}>{t('Departments', 'الأقسام')}</p>
              {deptResults.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={styles.resultItem}
                  onClick={() => handleSelectDepartment(cat)}
                >
                  <Building2 size={18} className={styles.resultIcon} style={{ color: cat.color }} />
                  <div>
                    <strong>{getLocalizedField(cat, 'name', language)}</strong>
                    {cat.description_en || cat.description_ar ? (
                      <p>{getLocalizedField(cat, 'description', language).slice(0, 100)}</p>
                    ) : null}
                  </div>
                </button>
              ))}
            </div>
          )}

          {eventResults.length > 0 && (
            <div className={styles.section}>
              <p className={styles.sectionLabel}>{t('Events', 'الأحداث')}</p>
              {eventResults.map((event) => (
                <button
                  key={event.id}
                  type="button"
                  className={styles.resultItem}
                  onClick={() => handleSelectEvent(event)}
                >
                  {event.year ? (
                    <span className={styles.resultYear}>{event.year}</span>
                  ) : (
                    <CalendarDays size={18} className={styles.resultIcon} />
                  )}
                  <div>
                    <strong>{getLocalizedField(event, 'title', language)}</strong>
                    <p>{getLocalizedField(event, 'description', language).slice(0, 100)}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
