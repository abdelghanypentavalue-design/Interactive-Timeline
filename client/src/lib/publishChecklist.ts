import type { ProjectFull } from '../types';

export type ChecklistLevel = 'error' | 'warn' | 'ok';

export interface ChecklistItem {
  level: ChecklistLevel;
  message: string;
}

export interface PublishChecklistResult {
  items: ChecklistItem[];
  score: number;
  canPublish: boolean;
}

export function getPublishChecklist(project: ProjectFull): PublishChecklistResult {
  const items: ChecklistItem[] = [];
  const events = project.events || [];

  if (events.length === 0) {
    items.push({ level: 'error', message: 'Add at least one timeline event' });
  } else {
    items.push({ level: 'ok', message: `${events.length} event(s) added` });
  }

  if (!project.cover_image_url) {
    items.push({ level: 'warn', message: 'No cover image — recommended for splash and social sharing' });
  } else {
    items.push({ level: 'ok', message: 'Cover image set' });
  }

  const missingArTitle = events.filter((e) => e.title_en && !e.title_ar?.trim());
  if (missingArTitle.length > 0) {
    items.push({
      level: 'warn',
      message: `${missingArTitle.length} event(s) missing Arabic title`,
    });
  }

  const noMedia = events.filter(
    (e) =>
      !(e.images?.length || e.videos?.length || e.documents?.length || e.audios?.length || e.cover_image_url)
  );
  if (noMedia.length > 0) {
    items.push({ level: 'warn', message: `${noMedia.length} event(s) have no media` });
  }

  if (project.settings?.cta_enabled && project.settings.cta_url) {
    try {
      new URL(project.settings.cta_url);
      items.push({ level: 'ok', message: 'CTA link looks valid' });
    } catch {
      items.push({ level: 'error', message: 'CTA URL is invalid' });
    }
  }

  if (!project.theme) {
    items.push({ level: 'warn', message: 'No theme configured' });
  }

  const errors = items.filter((i) => i.level === 'error').length;
  const warnings = items.filter((i) => i.level === 'warn').length;
  const oks = items.filter((i) => i.level === 'ok').length;
  const total = items.length || 1;
  const score = Math.round(((oks + warnings * 0.5) / total) * 100);

  return {
    items,
    score: Math.min(100, score),
    canPublish: errors === 0 && events.length > 0,
  };
}
