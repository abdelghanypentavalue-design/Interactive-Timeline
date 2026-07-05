const favoritesKey = (slug: string) => `tl-favorites-${slug}`;
const viewedKey = (slug: string) => `tl-viewed-${slug}`;
const hintsKey = (slug: string) => `tl-hints-${slug}`;
const langKey = (slug: string) => `tl-lang-${slug}`;

function readIds(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function writeIds(key: string, ids: string[]) {
  localStorage.setItem(key, JSON.stringify(ids));
}

export function getFavorites(slug: string): string[] {
  return readIds(favoritesKey(slug));
}

export function isFavorite(slug: string, eventId: string): boolean {
  return getFavorites(slug).includes(eventId);
}

export function toggleFavorite(slug: string, eventId: string): string[] {
  const current = getFavorites(slug);
  const next = current.includes(eventId)
    ? current.filter((id) => id !== eventId)
    : [...current, eventId];
  writeIds(favoritesKey(slug), next);
  return next;
}

export function getViewedEventIds(slug: string): string[] {
  return readIds(viewedKey(slug));
}

export function markEventViewed(slug: string, eventId: string): string[] {
  const current = getViewedEventIds(slug);
  if (current.includes(eventId)) return current;
  const next = [...current, eventId];
  writeIds(viewedKey(slug), next);
  return next;
}

export function areHintsDismissed(slug: string): boolean {
  return localStorage.getItem(hintsKey(slug)) === '1';
}

export function dismissHints(slug: string) {
  localStorage.setItem(hintsKey(slug), '1');
}

export function getSavedLanguage(slug: string): 'en' | 'ar' | null {
  const v = localStorage.getItem(langKey(slug));
  return v === 'en' || v === 'ar' ? v : null;
}

export function saveLanguageChoice(slug: string, lang: 'en' | 'ar') {
  localStorage.setItem(langKey(slug), lang);
}

export function detectBrowserLanguage(): 'en' | 'ar' {
  const lang = navigator.language?.toLowerCase() || '';
  return lang.startsWith('ar') ? 'ar' : 'en';
}
