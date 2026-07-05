import type { TimelineEvent } from '../types';
import { getLocalizedField } from '../types';

export function findOnThisDayEvents(events: TimelineEvent[], now = new Date()): TimelineEvent[] {
  const month = now.getMonth() + 1;
  const day = now.getDate();

  return events.filter((event) => {
    if (!event.full_date) return false;
    const d = new Date(event.full_date);
    if (Number.isNaN(d.getTime())) return false;
    return d.getMonth() + 1 === month && d.getDate() === day;
  });
}

export function onThisDayLabel(event: TimelineEvent, language: 'en' | 'ar'): string {
  const title = getLocalizedField(event, 'title', language);
  const year = event.year ? ` (${event.year})` : '';
  return language === 'ar'
    ? `في مثل هذا اليوم: ${title}${year}`
    : `On this day: ${title}${year}`;
}
