import { useState, useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';
import type { TimelineEvent } from '../../types';
import { getLocalizedField } from '../../types';
import { useTimelineStore } from '../../stores/timelineStore';
import { api } from '../../lib/api';
import styles from './TimelineSearch.module.css';

interface Props {
  slug: string;
  events: TimelineEvent[];
}

export default function TimelineSearch({ slug, events }: Props) {
  const isOpen = useTimelineStore((s) => s.isSearchOpen);
  const setSearchOpen = useTimelineStore((s) => s.setSearchOpen);
  const setActiveEvent = useTimelineStore((s) => s.setActiveEvent);
  const setViewMode = useTimelineStore((s) => s.setViewMode);
  const language = useTimelineStore((s) => s.language);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TimelineEvent[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const data = await api.public.search(slug, query, language);
        setResults(data);
      } catch {
        const q = query.toLowerCase();
        const filtered = events.filter((e) => {
          const title = getLocalizedField(e, 'title', language).toLowerCase();
          const desc = getLocalizedField(e, 'description', language).toLowerCase();
          return title.includes(q) || desc.includes(q) || e.year?.toString().includes(q);
        });
        setResults(filtered);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query, slug, language, events]);

  const handleSelect = (event: TimelineEvent) => {
    const index = events.findIndex((e) => e.id === event.id);
    if (index >= 0) {
      setViewMode('events');
      setActiveEvent(index);
    }
    setSearchOpen(false);
    setQuery('');
  };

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
            placeholder={language === 'ar' ? 'بحث...' : 'Search timeline...'}
            className={styles.input}
          />
          <button onClick={() => setSearchOpen(false)} className={styles.closeBtn}>
            <X size={20} />
          </button>
        </div>
        <div className={styles.results}>
          {results.length === 0 && query && (
            <p className={styles.noResults}>
              {language === 'ar' ? 'لا توجد نتائج' : 'No results found'}
            </p>
          )}
          {results.map((event) => (
            <button key={event.id} className={styles.resultItem} onClick={() => handleSelect(event)}>
              <span className={styles.resultYear}>{event.year}</span>
              <div>
                <strong>{getLocalizedField(event, 'title', language)}</strong>
                <p>{getLocalizedField(event, 'description', language).slice(0, 100)}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
