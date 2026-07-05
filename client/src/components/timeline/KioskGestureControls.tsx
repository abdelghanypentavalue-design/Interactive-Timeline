import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTimelineStore } from '../../stores/timelineStore';
import styles from './KioskGestureControls.module.css';

interface Props {
  eventCount: number;
}

export default function KioskGestureControls({ eventCount }: Props) {
  const activeEventIndex = useTimelineStore((s) => s.activeEventIndex);
  const setActiveEvent = useTimelineStore((s) => s.setActiveEvent);
  const markInteraction = useTimelineStore((s) => s.markInteraction);

  if (eventCount < 2) return null;

  const go = (delta: number) => {
    const next = Math.max(0, Math.min(eventCount - 1, activeEventIndex + delta));
    setActiveEvent(next);
    markInteraction();
  };

  return (
    <div className={styles.zones} aria-hidden>
      <button type="button" className={styles.zoneLeft} onClick={() => go(-1)} aria-label="Previous">
        <ChevronLeft size={48} />
      </button>
      <button type="button" className={styles.zoneRight} onClick={() => go(1)} aria-label="Next">
        <ChevronRight size={48} />
      </button>
    </div>
  );
}
