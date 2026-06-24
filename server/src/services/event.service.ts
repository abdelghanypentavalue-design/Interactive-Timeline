import { getSupabase } from '../lib/supabase.js';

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
