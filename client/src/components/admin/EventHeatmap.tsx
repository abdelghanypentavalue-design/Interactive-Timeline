import type { ProjectFull, ProjectAnalytics } from '../../types';

interface HeatItem {
  eventId: string;
  title: string;
  views: number;
  dwellSeconds: number;
  heat: number;
}

interface Props {
  project: ProjectFull;
  analytics: ProjectAnalytics;
}

export default function EventHeatmap({ project, analytics }: Props) {
  const dwell = analytics.event_dwell_seconds || {};
  const views = analytics.event_views || {};

  const items: HeatItem[] = (project.events || []).map((e) => {
    const v = views[e.id] || 0;
    const d = dwell[e.id] || 0;
    return {
      eventId: e.id,
      title: e.title_en || 'Untitled',
      views: v,
      dwellSeconds: d,
      heat: v + d / 10,
    };
  });

  const sorted = [...items].sort((a, b) => b.heat - a.heat);
  const maxHeat = sorted[0]?.heat || 1;

  if (!sorted.length) {
    return <p className="section-hint">No event engagement data yet.</p>;
  }

  return (
    <div style={{ marginTop: '1rem' }}>
      <h4 style={{ marginBottom: '0.75rem', fontSize: '0.9375rem' }}>Engagement heatmap</h4>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {sorted.slice(0, 12).map((item) => {
          const pct = Math.round((item.heat / maxHeat) * 100);
          const avgDwell = item.views > 0 ? Math.round(item.dwellSeconds / item.views) : 0;
          return (
            <div key={item.eventId}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.8125rem',
                  marginBottom: '0.2rem',
                }}
              >
                <span>{item.title}</span>
                <span style={{ opacity: 0.7 }}>
                  {item.views} views · {avgDwell}s avg dwell
                </span>
              </div>
              <div
                style={{
                  height: 8,
                  borderRadius: 4,
                  background: 'var(--ss-border, #2D2340)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${pct}%`,
                    height: '100%',
                    borderRadius: 4,
                    background: `linear-gradient(90deg, #6B3FA0, #9D6FD9)`,
                    transition: 'width 0.3s',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
