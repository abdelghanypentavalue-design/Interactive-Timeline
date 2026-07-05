import { getSupabase } from '../lib/supabase.js';
import { getProjectPreviewByToken } from './project.service.js';

export type FeedbackStatus = 'comment' | 'approved' | 'needs_changes';

export interface ClientFeedback {
  id: string;
  project_id: string;
  event_id: string | null;
  media_id?: string | null;
  media_label?: string | null;
  reviewer_name: string;
  comment: string;
  status: FeedbackStatus;
  created_at: string;
}

export async function submitClientFeedback(
  slug: string,
  token: string,
  data: {
    reviewer_name: string;
    comment: string;
    status: FeedbackStatus;
    event_id?: string | null;
    media_id?: string | null;
    media_label?: string | null;
  }
) {
  const project = await getProjectPreviewByToken(slug, token);
  const supabase = getSupabase();

  const { data: row, error } = await supabase
    .from('client_feedback')
    .insert({
      project_id: project.id,
      event_id: data.event_id || null,
      media_id: data.media_id || null,
      media_label: data.media_label || null,
      reviewer_name: data.reviewer_name.trim(),
      comment: data.comment.trim(),
      status: data.status,
    })
    .select()
    .single();

  if (error || !row) throw new Error(error?.message || 'Failed to save feedback');
  return row as ClientFeedback;
}

export async function getProjectFeedback(projectId: string): Promise<ClientFeedback[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('client_feedback')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data || []) as ClientFeedback[];
}

export async function getPublicFeedbackQuotes(slug: string): Promise<Pick<ClientFeedback, 'id' | 'reviewer_name' | 'comment'>[]> {
  const supabase = getSupabase();
  const { data: project } = await supabase.from('projects').select('id, status').eq('slug', slug).single();
  if (!project?.id || project.status !== 'published') return [];

  const { data, error } = await supabase
    .from('client_feedback')
    .select('id, reviewer_name, comment')
    .eq('project_id', project.id)
    .eq('status', 'approved')
    .order('created_at', { ascending: false })
    .limit(20);

  if (error) return [];
  return (data || []).filter((r) => r.comment?.trim());
}

export async function deleteClientFeedback(feedbackId: string, projectId: string): Promise<void> {
  const supabase = getSupabase();
  const { error } = await supabase
    .from('client_feedback')
    .delete()
    .eq('id', feedbackId)
    .eq('project_id', projectId);

  if (error) throw new Error(error.message);
}
