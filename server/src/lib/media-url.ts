import { config } from '../config.js';
import { isLocalMode } from './supabase.js';

/** Build a URL that works in dev (via Vite proxy) and production. */
export function getPublicMediaUrl(fileName: string): string {
  const normalized = fileName.replace(/\\/g, '/');
  if (isLocalMode()) {
    return `/uploads/${normalized}`;
  }
  const base = config.storage.publicUrl.replace(/\/$/, '');
  return `${base}/${normalized}`;
}

export function normalizeMediaUrl(url: string | null | undefined): string {
  if (!url) return '';
  if (url.startsWith('/uploads/')) return url;
  try {
    const parsed = new URL(url);
    if (parsed.pathname.startsWith('/uploads/')) return parsed.pathname;
  } catch {
    /* keep as-is */
  }
  return url;
}
