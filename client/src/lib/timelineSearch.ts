import type { ProjectFull, TimelineEvent, Category, Language } from '../types';
import { getLocalizedField } from '../types';

export interface TimelineSearchResults {
  events: TimelineEvent[];
  departments: Category[];
}

export function searchTimelineLocal(
  project: ProjectFull,
  query: string,
  language: Language
): TimelineSearchResults {
  const q = query.toLowerCase().trim();
  if (!q) return { events: [], departments: [] };

  const events = (project.events || []).filter((e) => {
    const title = getLocalizedField(e, 'title', language).toLowerCase();
    const desc = getLocalizedField(e, 'description', language).toLowerCase();
    const catName = e.category
      ? (language === 'ar' ? e.category.name_ar : e.category.name_en)?.toLowerCase() || ''
      : '';
    const tagMatch = e.tags?.some((t) => {
      const name = (language === 'ar' ? t.name_ar : t.name_en)?.toLowerCase() || '';
      return name.includes(q);
    });
    return (
      title.includes(q) ||
      desc.includes(q) ||
      catName.includes(q) ||
      tagMatch ||
      e.year?.toString().includes(q)
    );
  });

  const departments = (project.categories || []).filter((cat) => {
    const name = getLocalizedField(cat, 'name', language).toLowerCase();
    const desc = getLocalizedField(cat, 'description', language).toLowerCase();
    return name.includes(q) || desc.includes(q);
  });

  return { events, departments };
}

export function departmentGroupMatchesQuery(
  group: { category: Category | null; events: TimelineEvent[] },
  query: string,
  language: Language
): boolean {
  const q = query.toLowerCase().trim();
  if (!q) return true;

  if (group.category) {
    const name = getLocalizedField(group.category, 'name', language).toLowerCase();
    const desc = getLocalizedField(group.category, 'description', language).toLowerCase();
    if (name.includes(q) || desc.includes(q)) return true;
  } else if ('general'.includes(q) || (language === 'ar' ? 'عام' : 'general').includes(q)) {
    return true;
  }

  return group.events.some((e) => {
    const title = getLocalizedField(e, 'title', language).toLowerCase();
    const desc = getLocalizedField(e, 'description', language).toLowerCase();
    return title.includes(q) || desc.includes(q) || e.year?.toString().includes(q);
  });
}

/** True when an event is assigned to the given department/category id. */
export function eventMatchesDepartment(event: TimelineEvent, categoryId: string): boolean {
  if (!categoryId) return true;
  if (categoryId === 'general') {
    return !event.category_id && !event.category?.id;
  }
  return event.category_id === categoryId || event.category?.id === categoryId;
}

export function filterEventsByDepartment(events: TimelineEvent[], categoryId: string): TimelineEvent[] {
  if (!categoryId) return events;
  return events.filter((e) => eventMatchesDepartment(e, categoryId));
}
