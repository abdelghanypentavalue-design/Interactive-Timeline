import { trackTimelineEvent } from './analytics';

let dwellStart: number | null = null;
let dwellEventId: string | null = null;

export function startDwellTimer(eventId: string) {
  dwellStart = Date.now();
  dwellEventId = eventId;
}

export function flushDwellTime(slug: string) {
  if (!dwellStart || !dwellEventId) return;
  const seconds = Math.round((Date.now() - dwellStart) / 1000);
  if (seconds >= 2) {
    trackTimelineEvent(slug, 'event_dwell', {
      event_id: dwellEventId,
      dwell_seconds: seconds,
    });
  }
  dwellStart = null;
  dwellEventId = null;
}

export function switchDwellEvent(slug: string, nextEventId: string | null) {
  flushDwellTime(slug);
  if (nextEventId) startDwellTimer(nextEventId);
}
