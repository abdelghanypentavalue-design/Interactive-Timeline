import { v4 as uuidv4 } from 'uuid';
import { getSupabase } from '../lib/supabase.js';
import { config } from '../config.js';
import { getPublicMediaUrl } from '../lib/media-url.js';
import { getProjectIdBySlug } from './analytics.service.js';

export interface VisitorPhoto {
  id: string;
  project_id: string;
  file_url: string;
  caption: string | null;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export async function getApprovedPhotos(slug: string): Promise<VisitorPhoto[]> {
  const projectId = await getProjectIdBySlug(slug);
  if (!projectId) return [];
  const supabase = getSupabase();
  const { data } = await supabase
    .from('visitor_photos')
    .select('*')
    .eq('project_id', projectId)
    .eq('status', 'approved')
    .order('created_at', { ascending: false })
    .limit(48);
  return (data || []) as VisitorPhoto[];
}

export async function getProjectVisitorPhotos(projectId: string): Promise<VisitorPhoto[]> {
  const supabase = getSupabase();
  const { data } = await supabase
    .from('visitor_photos')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });
  return (data || []) as VisitorPhoto[];
}

export async function submitVisitorPhoto(
  slug: string,
  file: Express.Multer.File,
  caption?: string
): Promise<VisitorPhoto> {
  const projectId = await getProjectIdBySlug(slug);
  if (!projectId) throw Object.assign(new Error('Timeline not found'), { status: 404 });

  const ext = file.originalname.split('.').pop() || 'jpg';
  const fileName = `visitor-photos/${projectId}/${uuidv4()}.${ext}`;
  const supabase = getSupabase();
  const { error: uploadError } = await supabase.storage
    .from(config.storage.bucket)
    .upload(fileName, file.buffer, { contentType: file.mimetype, upsert: false });
  if (uploadError) throw new Error(uploadError.message);

  const row = {
    id: uuidv4(),
    project_id: projectId,
    file_url: getPublicMediaUrl(fileName),
    caption: caption?.trim().slice(0, 255) || null,
    status: 'pending',
    created_at: new Date().toISOString(),
  };

  const { data, error } = await supabase.from('visitor_photos').insert(row).select().single();
  if (error || !data) throw new Error(error?.message || 'Failed to save photo');
  return data as VisitorPhoto;
}

export async function updateVisitorPhotoStatus(
  photoId: string,
  projectId: string,
  status: 'approved' | 'rejected'
): Promise<void> {
  const supabase = getSupabase();
  const { error } = await supabase
    .from('visitor_photos')
    .update({ status })
    .eq('id', photoId)
    .eq('project_id', projectId);
  if (error) throw new Error(error.message);
}
