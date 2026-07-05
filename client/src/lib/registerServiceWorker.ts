export function registerTimelineServiceWorker(slug: string, enabled: boolean): void {
  if (!enabled || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker
    .register(`/sw.js?slug=${encodeURIComponent(slug)}`, { scope: '/' })
    .catch(() => {
      /* optional offline support */
    });
}
