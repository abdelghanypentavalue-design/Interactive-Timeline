import { jsPDF } from 'jspdf';
import type { ProjectFull, Language } from '../types';
import { getLocalizedField } from '../types';

export function downloadBrochurePdf(project: ProjectFull, language: Language = 'en') {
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

  const title = getLocalizedField(project, 'title', language);
  const desc = getLocalizedField(project, 'description', language);

  line('Shutter Studio — Timeline Brochure', 16, true);
  line(title, 14, true);
  if (project.company_name) line(project.company_name, 11);
  if (desc) line(desc, 10);
  line(`Generated: ${new Date().toLocaleString()}`, 9);
  y += 6;

  const events = [...(project.events || [])].sort((a, b) => a.sort_order - b.sort_order);
  line('Timeline Events', 13, true);

  for (const event of events) {
    const eventTitle = getLocalizedField(event, 'title', language);
    const eventDesc = getLocalizedField(event, 'description', language);
    const year = event.year ? ` (${event.year})` : '';
    line(`${eventTitle}${year}`, 11, true);
    if (event.stat_value) {
      const statLabel =
        (language === 'ar' ? event.stat_label_ar : event.stat_label_en) || '';
      line(`  ${event.stat_value}${statLabel ? ` — ${statLabel}` : ''}`, 10);
    }
    if (eventDesc) {
      const short = eventDesc.length > 220 ? `${eventDesc.slice(0, 217)}...` : eventDesc;
      line(short, 9);
    }
    y += 2;
  }

  line('Powered by Shutter Studio Interactive Timeline', 8);
  doc.save(`${project.slug}-brochure.pdf`);
}
