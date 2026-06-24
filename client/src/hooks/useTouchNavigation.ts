import { useEffect, useRef } from 'react';
import { useTimelineStore } from '../stores/timelineStore';

export function useTouchNavigation(totalEvents: number) {
  const setActiveEvent = useTimelineStore((s) => s.setActiveEvent);
  const activeIndex = useTimelineStore((s) => s.activeEventIndex);
  const markInteraction = useTimelineStore((s) => s.markInteraction);
  const touchStart = useRef<{ x: number; y: number; time: number } | null>(null);

  useEffect(() => {
    const handleTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      touchStart.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!touchStart.current) return;
      const touch = e.changedTouches[0];
      const dx = touch.clientX - touchStart.current.x;
      const dy = touch.clientY - touchStart.current.y;
      const dt = Date.now() - touchStart.current.time;
      touchStart.current = null;

      if (dt > 500) return;

      const isHorizontal = Math.abs(dx) > Math.abs(dy);
      const threshold = 50;

      if (isHorizontal && Math.abs(dx) > threshold) {
        markInteraction();
        const isRtl = document.documentElement.dir === 'rtl';
        const goNext = isRtl ? dx > 0 : dx < 0;
        if (goNext) {
          setActiveEvent(Math.min(activeIndex + 1, totalEvents - 1));
        } else {
          setActiveEvent(Math.max(activeIndex - 1, 0));
        }
      }
    };

    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [activeIndex, totalEvents, setActiveEvent, markInteraction]);
}
