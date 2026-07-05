import type { TimelineEvent, ProjectSettings } from '../types';

export interface AudiencePath {
  id: string;
  label_en: string;
  label_ar: string;
  category_id?: string;
  tag_id?: string;
  featured_only?: boolean;
}

const DEFAULT_PATHS: AudiencePath[] = [
  { id: 'investor', label_en: 'Investor', label_ar: 'مستثمر', featured_only: true },
  { id: 'employee', label_en: 'Employee', label_ar: 'موظف' },
  { id: 'partner', label_en: 'Partner', label_ar: 'شريك', featured_only: true },
  { id: 'guest', label_en: 'Guest', label_ar: 'زائر' },
];

export function parseAudiencePaths(settings?: ProjectSettings): AudiencePath[] {
  const raw = settings?.audience_paths_json;
  if (!raw) return DEFAULT_PATHS;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.length) return DEFAULT_PATHS;
    return parsed.filter((p) => p && p.id && p.label_en);
  } catch {
    return DEFAULT_PATHS;
  }
}

export function filterEventsByAudiencePath(
  events: TimelineEvent[],
  path: AudiencePath | null
): TimelineEvent[] {
  if (!path) return events;

  let filtered = [...events];

  if (path.category_id) {
    filtered = filtered.filter(
      (e) => e.category_id === path.category_id || e.category?.id === path.category_id
    );
  }

  if (path.tag_id) {
    filtered = filtered.filter((e) => e.tags?.some((t) => t.id === path.tag_id));
  }

  if (path.featured_only) {
    const featured = filtered.filter((e) => e.is_featured);
    if (featured.length) filtered = featured;
  }

  return filtered.length ? filtered : events;
}

export function audiencePathStorageKey(slug: string) {
  return `tl-audience-path-${slug}`;
}

export function getSavedAudiencePathId(slug: string): string | null {
  return sessionStorage.getItem(audiencePathStorageKey(slug));
}

export function saveAudiencePathId(slug: string, pathId: string) {
  sessionStorage.setItem(audiencePathStorageKey(slug), pathId);
}

export function welcomeCardStorageKey(slug: string) {
  return `tl-welcome-card-done-${slug}`;
}

export function isWelcomeCardDone(slug: string): boolean {
  return sessionStorage.getItem(welcomeCardStorageKey(slug)) === '1';
}

export function markWelcomeCardDone(slug: string) {
  sessionStorage.setItem(welcomeCardStorageKey(slug), '1');
}
