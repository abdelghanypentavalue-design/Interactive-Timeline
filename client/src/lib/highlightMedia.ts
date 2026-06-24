import type { ProjectFull } from '../types';
import { bestImageUrl, resolveMediaUrl } from './mediaUrl';

export interface HighlightItem {
  url: string;
  type: 'image' | 'video';
  alt: string;
}

export function collectHighlightMedia(project: ProjectFull): HighlightItem[] {
  const items: HighlightItem[] = [];
  const featured = project.events?.filter((e) => e.is_featured) || [];
  const rest = project.events?.filter((e) => !e.is_featured) || [];

  const addEventMedia = (event: NonNullable<ProjectFull['events']>[number]) => {
    for (const img of event.images || []) {
      items.push({ url: bestImageUrl(img), type: 'image', alt: event.title_en });
    }
    for (const vid of event.videos || []) {
      items.push({ url: resolveMediaUrl(vid.file_url), type: 'video', alt: event.title_en });
    }
  };

  for (const event of [...featured, ...rest]) addEventMedia(event);

  for (const cat of project.categories || []) {
    for (const img of cat.images || []) {
      items.push({ url: bestImageUrl(img), type: 'image', alt: cat.name_en });
    }
    for (const vid of cat.videos || []) {
      items.push({ url: resolveMediaUrl(vid.file_url), type: 'video', alt: cat.name_en });
    }
  }

  return items;
}

export function getFeaturedEvents(project: ProjectFull) {
  return (project.events || []).filter((e) => e.is_featured);
}
