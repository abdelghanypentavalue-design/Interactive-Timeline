import { getSupabase } from '../lib/supabase.js';

export interface ProjectAnalytics {
  project_id: string;
  page_views: number;
  splash_starts: number;
  cta_clicks: number;
  language_en: number;
  language_ar: number;
  event_views: Record<string, number>;
  updated_at: string;
}

const defaultAnalytics = (projectId: string): ProjectAnalytics => ({
  project_id: projectId,
  page_views: 0,
  splash_starts: 0,
  cta_clicks: 0,
  language_en: 0,
  language_ar: 0,
  event_views: {},
  updated_at: new Date().toISOString(),
});

export async function getAnalytics(projectId: string): Promise<ProjectAnalytics> {
  const supabase = getSupabase();
  const { data } = await supabase
    .from('project_analytics')
    .select('*')
    .eq('project_id', projectId)
    .single();

  if (!data) return defaultAnalytics(projectId);
  return {
    ...data,
    event_views: (data.event_views as Record<string, number>) || {},
  } as ProjectAnalytics;
}

async function ensureAnalytics(projectId: string): Promise<ProjectAnalytics> {
  const supabase = getSupabase();
  const { data } = await supabase
    .from('project_analytics')
    .select('*')
    .eq('project_id', projectId)
    .single();

  if (data) {
    return {
      ...data,
      event_views: (data.event_views as Record<string, number>) || {},
    } as ProjectAnalytics;
  }

  const row = defaultAnalytics(projectId);
  await supabase.from('project_analytics').insert(row);
  return row;
}

export type AnalyticsEventType =
  | 'page_view'
  | 'splash_start'
  | 'language_switch'
  | 'cta_click'
  | 'event_view';

export async function trackAnalytics(
  projectId: string,
  type: AnalyticsEventType,
  meta?: { event_id?: string; language?: 'en' | 'ar' }
): Promise<void> {
  const current = await ensureAnalytics(projectId);
  const updated: ProjectAnalytics = {
    ...current,
    updated_at: new Date().toISOString(),
    event_views: { ...current.event_views },
  };

  switch (type) {
    case 'page_view':
      updated.page_views += 1;
      break;
    case 'splash_start':
      updated.splash_starts += 1;
      break;
    case 'cta_click':
      updated.cta_clicks += 1;
      break;
    case 'language_switch':
      if (meta?.language === 'ar') updated.language_ar += 1;
      else updated.language_en += 1;
      break;
    case 'event_view':
      if (meta?.event_id) {
        updated.event_views[meta.event_id] = (updated.event_views[meta.event_id] || 0) + 1;
      }
      break;
  }

  const supabase = getSupabase();
  await supabase
    .from('project_analytics')
    .update({
      page_views: updated.page_views,
      splash_starts: updated.splash_starts,
      cta_clicks: updated.cta_clicks,
      language_en: updated.language_en,
      language_ar: updated.language_ar,
      event_views: updated.event_views,
      updated_at: updated.updated_at,
    })
    .eq('project_id', projectId);
}

export async function getProjectIdBySlug(slug: string): Promise<string | null> {
  const supabase = getSupabase();
  const { data } = await supabase
    .from('projects')
    .select('id')
    .eq('slug', slug)
    .eq('status', 'published')
    .single();
  return data?.id || null;
}
