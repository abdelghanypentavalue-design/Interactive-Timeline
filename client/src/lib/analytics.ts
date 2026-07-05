type AnalyticsEventType =
  | 'page_view'
  | 'splash_start'
  | 'language_switch'
  | 'cta_click'
  | 'event_view'
  | 'lead_click'
  | 'share_click'
  | 'event_dwell';

const trackedSessions = new Set<string>();

function sessionKey(slug: string, type: AnalyticsEventType, extra?: string) {
  return `${slug}:${type}:${extra || ''}`;
}

export function trackTimelineEvent(
  slug: string,
  type: AnalyticsEventType,
  meta?: { event_id?: string; language?: 'en' | 'ar'; dwell_seconds?: number },
  oncePerSession = false
) {
  const key = sessionKey(slug, type, meta?.event_id || meta?.language);
  if (oncePerSession && trackedSessions.has(key)) return;
  if (oncePerSession) trackedSessions.add(key);

  fetch(`/api/timeline/${slug}/track`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, ...meta }),
  }).catch(() => {
    /* silent — server may be restarting */
  });
}
