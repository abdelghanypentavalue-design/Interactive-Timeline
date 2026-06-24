import { useEffect, useRef, useCallback } from 'react';
import { useTimelineStore } from '../stores/timelineStore';

export function useAutoplay(
  totalEvents: number,
  enabled: boolean,
  intervalMs: number
) {
  const activeIndex = useTimelineStore((s) => s.activeEventIndex);
  const setActiveEvent = useTimelineStore((s) => s.setActiveEvent);
  const isAutoplay = useTimelineStore((s) => s.isAutoplay);
  const userInteracted = useTimelineStore((s) => s.userInteracted);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!enabled || !isAutoplay || userInteracted || totalEvents <= 1) {
      clearTimer();
      return;
    }

    timerRef.current = setInterval(() => {
      const current = useTimelineStore.getState().activeEventIndex;
      const next = (current + 1) % totalEvents;
      setActiveEvent(next);
    }, intervalMs);

    return clearTimer;
  }, [enabled, isAutoplay, userInteracted, totalEvents, intervalMs, setActiveEvent, clearTimer, activeIndex]);

  return { clearTimer };
}
