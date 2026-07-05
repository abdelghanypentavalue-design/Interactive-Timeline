import { jsPDF } from 'jspdf';
import type { ProjectFull, ProjectAnalytics } from '../types';

interface ReportEvent {
  title: string;
  count: number;
}

export function downloadAnalyticsReport(
  project: ProjectFull,
  analytics: ProjectAnalytics,
  topEvents: ReportEvent[]
) {
  const doc = new jsPDF();
  const margin = 20;
  let y = margin;

  const line = (text: string, size = 11, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    const lines = doc.splitTextToSize(text, 170);
    if (y + lines.length * 6 > 280) {
      doc.addPage();
      y = margin;
    }
    doc.text(lines, margin, y);
    y += lines.length * 6 + 4;
  };

  line('Shutter Studio — Timeline Analytics Report', 16, true);
  line(project.title_en, 13, true);
  line(`Company: ${project.company_name}`);
  line(`Generated: ${new Date().toLocaleString()}`);
  line(`Report period ends: ${new Date(analytics.updated_at).toLocaleString()}`);
  y += 4;

  line('Overview', 13, true);
  line(`Page views: ${analytics.page_views}`);
  line(`Splash starts: ${analytics.splash_starts}`);
  line(`CTA clicks: ${analytics.cta_clicks}`);
  line(`English language switches: ${analytics.language_en}`);
  line(`Arabic language switches: ${analytics.language_ar}`);
  y += 4;

  if (topEvents.length > 0) {
    line('Most viewed events', 13, true);
    for (const ev of topEvents) {
      line(`• ${ev.title} — ${ev.count} views`);
    }
  }

  line('Powered by Shutter Studio Interactive Timeline', 9);
  doc.save(`${project.slug}-analytics-report.pdf`);
}
