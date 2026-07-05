import type { TimelineEvent } from '../types';

export function getDailyHighlightEvent(events: TimelineEvent[]): TimelineEvent | null {
  const pool = events.filter((e) => e.is_featured);
  const list = pool.length > 0 ? pool : events;
  if (!list.length) return null;
  const dayIndex = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86_400_000
  );
  return list[dayIndex % list.length];
}
