import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';
import { getSupabase, type MediaType } from '../lib/supabase.js';
import { config } from '../config.js';
import { getMediaTypeFromFile } from '../middleware/upload.js';
import { getPublicMediaUrl } from '../lib/media-url.js';
import { extractVideoThumbnail } from '../lib/video-thumbnail.js';

interface UploadResult {
  id: string;
  file_name: string;
  original_name: string;
  file_url: string;
  thumbnail_url: string | null;
  media_type: MediaType;
  mime_type: string;
  file_size: number;
  width: number | null;
  height: number | null;
}

async function saveRawFile(
  supabase: ReturnType<typeof getSupabase>,
  file: Express.Multer.File,
  projectId: string,
  eventId?: string,
  categoryId?: string,
  mediaType?: MediaType
): Promise<UploadResult> {
  const type = mediaType ?? getMediaTypeFromFile(file);
  const ext = file.originalname.split('.').pop() || 'bin';
  const fileName = `${projectId}/${uuidv4()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(config.storage.bucket)
    .upload(fileName, file.buffer, { contentType: file.mimetype, upsert: false });

  if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`);

  const fileUrl = getPublicMediaUrl(fileName);
  let thumbnailUrl: string | null = null;
  let width: number | null = null;
  let height: number | null = null;

  if (type === 'image' && file.mimetype !== 'image/svg+xml') {
    try {
      const meta = await sharp(file.buffer, { failOn: 'none' }).metadata();
      width = meta.width ?? null;
      height = meta.height ?? null;
      const thumbName = `${projectId}/thumb_${uuidv4()}.webp`;
      const thumbBuffer = await sharp(file.buffer, { failOn: 'none' })
        .rotate()
        .resize(400, 400, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 75 })
        .toBuffer();
      const { error: thumbError } = await supabase.storage
        .from(config.storage.bucket)
        .upload(thumbName, thumbBuffer, { contentType: 'image/webp', upsert: false });
      if (!thumbError) thumbnailUrl = getPublicMediaUrl(thumbName);
    } catch {
      /* thumbnail optional */
    }
  }

  if (type === 'video') {
    try {
      const thumbBuffer = await extractVideoThumbnail(file.buffer);
      if (thumbBuffer) {
        const thumbName = `${projectId}/thumb_${uuidv4()}.webp`;
        const { error: thumbError } = await supabase.storage
          .from(config.storage.bucket)
          .upload(thumbName, thumbBuffer, { contentType: 'image/webp', upsert: false });
        if (!thumbError) thumbnailUrl = getPublicMediaUrl(thumbName);
      }
    } catch {
      /* thumbnail optional */
    }
  }

  const { data: mediaRecord, error: dbError } = await supabase
    .from('media_files')
    .insert({
      project_id: projectId,
      event_id: eventId || null,
      category_id: categoryId || null,
      file_name: fileName,
      original_name: file.originalname,
      file_url: fileUrl,
      thumbnail_url: thumbnailUrl,
      media_type: type,
      mime_type: file.mimetype,
      file_size: file.size,
      width,
      height,
    })
    .select()
    .single();

  if (dbError) throw new Error(`Database error: ${dbError.message}`);
  return mediaRecord as UploadResult;
}

export async function uploadMediaFile(
  file: Express.Multer.File,
  projectId: string,
  options?: { eventId?: string; categoryId?: string }
): Promise<UploadResult> {
  const eventId = options?.eventId;
  const categoryId = options?.categoryId;
  const supabase = getSupabase();
  const mediaType = getMediaTypeFromFile(file);

  if (mediaType !== 'image' || file.mimetype === 'image/svg+xml' || file.mimetype === 'image/gif') {
    return saveRawFile(supabase, file, projectId, eventId, categoryId, mediaType);
  }

  try {
    const optimized = await sharp(file.buffer, { failOn: 'none', limitInputPixels: false })
      .rotate()
      .resize(4096, 4096, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer({ resolveWithObject: true });

    const thumbName = `${projectId}/thumb_${uuidv4()}.webp`;
    let thumbnailUrl: string | null = null;
    try {
      const thumbBuffer = await sharp(file.buffer, { failOn: 'none' })
        .rotate()
        .resize(400, 400, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 75 })
        .toBuffer();
      const { error: thumbError } = await supabase.storage
        .from(config.storage.bucket)
        .upload(thumbName, thumbBuffer, { contentType: 'image/webp', upsert: false });
      if (!thumbError) thumbnailUrl = getPublicMediaUrl(thumbName);
    } catch {
      /* optional */
    }

    const webpName = `${projectId}/${uuidv4()}.webp`;
    const { error: uploadError } = await supabase.storage
      .from(config.storage.bucket)
      .upload(webpName, optimized.data, { contentType: 'image/webp', upsert: false });

    if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`);

    const fileUrl = getPublicMediaUrl(webpName);

    const { data: mediaRecord, error: dbError } = await supabase
      .from('media_files')
      .insert({
        project_id: projectId,
        event_id: eventId || null,
        category_id: categoryId || null,
        file_name: webpName,
        original_name: file.originalname,
        file_url: fileUrl,
        thumbnail_url: thumbnailUrl,
        media_type: 'image',
        mime_type: 'image/webp',
        file_size: optimized.data.length,
        width: optimized.info.width,
        height: optimized.info.height,
      })
      .select()
      .single();

    if (dbError) throw new Error(`Database error: ${dbError.message}`);
    return mediaRecord as UploadResult;
  } catch {
    return saveRawFile(supabase, file, projectId, eventId, categoryId, 'image');
  }
}

export async function updateMediaFile(mediaId: string, data: Record<string, unknown>) {
  const supabase = getSupabase();
  const { data: media, error } = await supabase
    .from('media_files')
    .update(data)
    .eq('id', mediaId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return media;
}

export async function deleteMediaFile(mediaId: string): Promise<void> {
  const supabase = getSupabase();
  const { data: media } = await supabase.from('media_files').select('*').eq('id', mediaId).single();
  if (!media) return;

  await supabase.storage.from(config.storage.bucket).remove([media.file_name]);
  if (media.thumbnail_url) {
    const thumbPath = media.thumbnail_url.split('/').slice(-2).join('/');
    await supabase.storage.from(config.storage.bucket).remove([thumbPath]);
  }
  await supabase.from('media_files').delete().eq('id', mediaId);
}
