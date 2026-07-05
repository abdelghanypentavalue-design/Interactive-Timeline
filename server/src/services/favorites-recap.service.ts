import { v4 as uuidv4 } from 'uuid';
import { getSupabase } from '../lib/supabase.js';
import { getProjectIdBySlug } from './analytics.service.js';

export interface FavoriteRecap {
  id: string;
  project_id: string;
  email: string;
  event_ids: string[];
  recap_token: string;
  created_at: string;
}

export async function submitFavoriteRecap(
  slug: string,
  email: string,
  eventIds: string[]
): Promise<{ recap_token: string; recap_url: string } | null> {
  const projectId = await getProjectIdBySlug(slug);
  if (!projectId || !email.trim() || eventIds.length === 0) return null;

  const token = uuidv4().replace(/-/g, '');
  const supabase = getSupabase();

  await supabase.from('favorite_recaps').insert({
    id: uuidv4(),
    project_id: projectId,
    email: email.trim().toLowerCase(),
    event_ids: eventIds,
    recap_token: token,
    created_at: new Date().toISOString(),
  });

  const analytics = await supabase
    .from('project_analytics')
    .select('favorite_recap_count')
    .eq('project_id', projectId)
    .single();

  const count = (analytics.data?.favorite_recap_count as number) ?? 0;
  await supabase
    .from('project_analytics')
    .update({
      favorite_recap_count: count + 1,
      updated_at: new Date().toISOString(),
    })
    .eq('project_id', projectId);

  return {
    recap_token: token,
    recap_url: `/timeline/${slug}?recap=${token}`,
  };
}

export async function getRecapByToken(
  slug: string,
  token: string
): Promise<FavoriteRecap | null> {
  const projectId = await getProjectIdBySlug(slug);
  if (!projectId) return null;

  const supabase = getSupabase();
  const { data } = await supabase
    .from('favorite_recaps')
    .select('*')
    .eq('project_id', projectId)
    .eq('recap_token', token)
    .single();

  if (!data) return null;
  return {
    ...data,
    event_ids: Array.isArray(data.event_ids) ? data.event_ids : [],
  } as FavoriteRecap;
}

export async function listRecaps(projectId: string): Promise<FavoriteRecap[]> {
  const supabase = getSupabase();
  const { data } = await supabase
    .from('favorite_recaps')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false })
    .limit(50);

  return (data || []).map((row) => ({
    ...row,
    event_ids: Array.isArray(row.event_ids) ? row.event_ids : [],
  })) as FavoriteRecap[];
}
