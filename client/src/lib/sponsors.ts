import type { ProjectSettings } from '../types';

export interface SponsorSpotlight {
  id: string;
  name: string;
  logo_url: string;
  tagline_en: string;
  tagline_ar: string;
  url?: string;
}

export function parseSponsors(settings?: ProjectSettings): SponsorSpotlight[] {
  const raw = settings?.sponsors_json;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((s) => s && s.name && s.logo_url);
  } catch {
    return [];
  }
}

export function stringifySponsors(sponsors: SponsorSpotlight[]): string {
  return JSON.stringify(sponsors);
}
