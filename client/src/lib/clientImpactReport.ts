import { jsPDF } from 'jspdf';
import type { ProjectFull, ProjectAnalytics } from '../types';

interface ReportEvent {
  title: string;
  count: number;
}

interface FeedbackQuote {
  reviewer_name: string;
  comment: string;
}

export function downloadClientImpactReport(
  project: ProjectFull,
  analytics: ProjectAnalytics & { lead_clicks?: number; share_clicks?: number },
  topEvents: ReportEvent[],
  feedbackQuotes: FeedbackQuote[] = []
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

  line('Client Impact Report', 16, true);
  line(project.title_en, 13, true);
  line(project.company_name || '');
  line(`Generated: ${new Date().toLocaleString()}`);
  y += 4;

  line('Engagement summary', 13, true);
  line(`Total visitors: ${analytics.page_views}`);
  line(`Journey starts: ${analytics.splash_starts}`);
  line(`CTA clicks: ${analytics.cta_clicks}`);
  line(`Lead captures: ${analytics.lead_clicks ?? 0}`);
  line(`Event shares: ${analytics.share_clicks ?? 0}`);
  y += 4;

  if (topEvents.length) {
    line('Top moments', 13, true);
    for (const ev of topEvents.slice(0, 8)) {
      line(`• ${ev.title} — ${ev.count} views`);
    }
    y += 2;
  }

  if (feedbackQuotes.length) {
    line('Visitor voices (approved)', 13, true);
    for (const q of feedbackQuotes.slice(0, 5)) {
      line(`"${q.comment}" — ${q.reviewer_name}`, 10);
    }
  }

  line('Prepared by Shutter Studio Interactive Timeline', 9);
  doc.save(`${project.slug}-impact-report.pdf`);
}
