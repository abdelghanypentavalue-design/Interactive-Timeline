/** Normalize stored media URLs so they work through the Vite proxy (relative paths). */
export function resolveMediaUrl(url: string | null | undefined): string {
  if (!url) return '';
  try {
    if (url.startsWith('/')) return url;
    const parsed = new URL(url);
    if (parsed.pathname.startsWith('/uploads/')) {
      return parsed.pathname;
    }
    return url;
  } catch {
    return url;
  }
}

/** Prefer full-quality original over thumbnail for display. */
export function bestImageUrl(file: { file_url: string; thumbnail_url?: string | null }): string {
  return resolveMediaUrl(file.file_url);
}
