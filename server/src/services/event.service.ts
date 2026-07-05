import { getSupabase } from '../lib/supabase.js';
import type { MediaFile } from '../lib/supabase.js';

async function cloneMediaRecord(
  projectId: string,
  media: MediaFile,
  eventId?: string | null,
  categoryId?: string | null
) {
  const supabase = getSupabase();
  const { id: _id, project_id: _pid, event_id: _eid, category_id: _cid, ...rest } = media;
  const { data: row, error } = await supabase
    .from('media_files')
    .insert({
      ...rest,
      project_id: projectId,
      event_id: eventId || null,
      category_id: categoryId || null,
    })
    .select()
    .single();

  if (error || !row) throw new Error(error?.message || 'Failed to clone media');

  if (eventId) {
    await linkMediaToEvent(
      eventId,
      row.id as string,
      row.media_type as 'image' | 'video' | 'document' | 'audio'
    );
  } else if (categoryId) {
    await linkMediaToCategory(categoryId, row.id as string);
  }

  return row;
}

export async function duplicateEvent(projectId: string, eventId: string) {
  const supabase = getSupabase();
  const { data: event, error } = await supabase
    .from('timeline_events')
    .select('*')
    .eq('id', eventId)
    .eq('project_id', projectId)
    .single();

  if (error || !event) throw Object.assign(new Error('Event not found'), { status: 404 });

  const { data: tagRows } = await supabase.from('event_tags').select('tag_id').eq('event_id', eventId);
  const { data: mediaFiles } = await supabase.from('media_files').select('*').eq('event_id', eventId);

  const {
    id: _id,
    created_at: _ca,
    updated_at: _ua,
    compare_before_media_id,
    compare_after_media_id,
    compare_enabled,
    ...eventData
  } = event as Record<string, unknown>;

  const created = await createEvent(projectId, {
    ...eventData,
    title_en: `${event.title_en} (Copy)`,
    sort_order: ((event.sort_order as number) ?? 0) + 1,
    tag_ids: (tagRows || []).map((r: { tag_id: string }) => r.tag_id),
    compare_enabled: false,
    compare_before_media_id: null,
    compare_after_media_id: null,
  });

  const newEventId = created.id as string;
  const mediaIdMap = new Map<string, string>();

  for (const m of (mediaFiles || []) as MediaFile[]) {
    const row = await cloneMediaRecord(projectId, m, newEventId, null);
    mediaIdMap.set(m.id, row.id as string);
  }

  if (compare_enabled && compare_before_media_id && compare_after_media_id) {
    const beforeId = mediaIdMap.get(compare_before_media_id as string);
    const afterId = mediaIdMap.get(compare_after_media_id as string);
    if (beforeId && afterId) {
      await updateEvent(newEventId, {
        compare_enabled: true,
        compare_before_media_id: beforeId,
        compare_after_media_id: afterId,
      });
    }
  }

  return created;
}

export async function createEvent(projectId: string, data: Record<string, unknown>) {
  const supabase = getSupabase();
  const tagIds = (data.tag_ids as string[]) || [];
  delete data.tag_ids;

  if (data.sort_order === undefined) {
    const { count } = await supabase
      .from('timeline_events')
      .select('*', { count: 'exact', head: true })
      .eq('project_id', projectId);
    data.sort_order = count || 0;
  }

  const { data: event, error } = await supabase
    .from('timeline_events')
    .insert({ ...data, project_id: projectId })
    .select()
    .single();

  if (error) throw new Error(error.message);

  if (tagIds.length) {
    await supabase.from('event_tags').insert(
      tagIds.map((tag_id) => ({ event_id: event.id, tag_id }))
    );
  }

  return event;
}

export async function updateEvent(eventId: string, data: Record<string, unknown>) {
  const supabase = getSupabase();
  const tagIds = data.tag_ids as string[] | undefined;
  delete data.tag_ids;

  const { data: event, error } = await supabase
    .from('timeline_events')
    .update(data)
    .eq('id', eventId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  if (tagIds !== undefined) {
    await supabase.from('event_tags').delete().eq('event_id', eventId);
    if (tagIds.length) {
      await supabase.from('event_tags').insert(
        tagIds.map((tag_id) => ({ event_id: eventId, tag_id }))
      );
    }
  }

  return event;
}

export async function deleteEvent(eventId: string) {
  const supabase = getSupabase();
  const { error } = await supabase.from('timeline_events').delete().eq('id', eventId);
  if (error) throw new Error(error.message);
}

export async function reorderEvents(items: { id: string; sort_order: number }[]) {
  const supabase = getSupabase();
  const updates = items.map(({ id, sort_order }) =>
    supabase.from('timeline_events').update({ sort_order }).eq('id', id)
  );
  await Promise.all(updates);
}

export async function createCategory(projectId: string, data: Record<string, unknown>) {
  const supabase = getSupabase();
  const { data: category, error } = await supabase
    .from('categories')
    .insert({ ...data, project_id: projectId })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return category;
}

export async function updateCategory(categoryId: string, data: Record<string, unknown>) {
  const supabase = getSupabase();
  const { data: category, error } = await supabase
    .from('categories')
    .update(data)
    .eq('id', categoryId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return category;
}

export async function deleteCategory(categoryId: string) {
  const supabase = getSupabase();
  const { error } = await supabase.from('categories').delete().eq('id', categoryId);
  if (error) throw new Error(error.message);
}

export async function createTag(projectId: string, data: Record<string, unknown>) {
  const supabase = getSupabase();
  const { data: tag, error } = await supabase
    .from('tags')
    .insert({ ...data, project_id: projectId })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return tag;
}

export async function deleteTag(tagId: string) {
  const supabase = getSupabase();
  const { error } = await supabase.from('tags').delete().eq('id', tagId);
  if (error) throw new Error(error.message);
}

export async function linkMediaToCategory(
  categoryId: string,
  mediaId: string
) {
  const supabase = getSupabase();
  const { error } = await supabase
    .from('media_files')
    .update({ category_id: categoryId })
    .eq('id', mediaId);

  if (error) throw new Error(error.message);
}

export async function linkMediaToEvent(
  eventId: string,
  mediaId: string,
  mediaType: 'image' | 'video' | 'document' | 'audio'
) {
  const supabase = getSupabase();
  const tableMap = {
    image: 'event_images',
    video: 'event_videos',
    document: 'event_documents',
    audio: 'event_audios',
  };
  const table = tableMap[mediaType];
  const mediaCol = 'media_file_id';

  await supabase.from('media_files').update({ event_id: eventId }).eq('id', mediaId);

  const { error } = await supabase.from(table).insert({
    event_id: eventId,
    [mediaCol]: mediaId,
  });

  if (error) throw new Error(error.message);
}
