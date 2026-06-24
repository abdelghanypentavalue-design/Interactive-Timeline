import slugify from 'slugify';
import { getSupabase, type ProjectFull, type EventWithMedia } from '../lib/supabase.js';
import { normalizeMediaUrl } from '../lib/media-url.js';

function normalizeMediaRecord<T extends { file_url?: string; thumbnail_url?: string | null }>(m: T): T {
  return {
    ...m,
    file_url: normalizeMediaUrl(m.file_url),
    thumbnail_url: m.thumbnail_url ? normalizeMediaUrl(m.thumbnail_url) : m.thumbnail_url,
  };
}

function normalizeProjectPayload(project: ProjectFull): ProjectFull {
  const categories = (project.categories as Array<Record<string, unknown>> | undefined)?.map((cat) => ({
    ...cat,
    images: ((cat.images as Array<{ file_url?: string; thumbnail_url?: string | null }>) || []).map(normalizeMediaRecord),
    videos: ((cat.videos as Array<{ file_url?: string; thumbnail_url?: string | null }>) || []).map(normalizeMediaRecord),
  }));

  return {
    ...project,
    cover_image_url: project.cover_image_url ? normalizeMediaUrl(project.cover_image_url) : project.cover_image_url,
    company_logo_url: project.company_logo_url ? normalizeMediaUrl(project.company_logo_url) : project.company_logo_url,
    events: (project.events || []).map((event) => ({
      ...event,
      cover_image_url: event.cover_image_url ? normalizeMediaUrl(event.cover_image_url) : event.cover_image_url,
      images: (event.images || []).map(normalizeMediaRecord),
      videos: (event.videos || []).map(normalizeMediaRecord),
      documents: (event.documents || []).map(normalizeMediaRecord),
      audios: (event.audios || []).map(normalizeMediaRecord),
    })),
    categories: categories as ProjectFull['categories'],
  };
}

export async function generateUniqueSlug(title: string, excludeId?: string): Promise<string> {
  const supabase = getSupabase();
  let base = slugify(title, { lower: true, strict: true });
  if (!base) base = 'project';

  let slug = base;
  let counter = 1;

  while (true) {
    let query = supabase.from('projects').select('id').eq('slug', slug);
    if (excludeId) query = query.neq('id', excludeId);
    const { data } = await query.limit(1);

    if (!data || data.length === 0) return slug;
    slug = `${base}-${counter++}`;
  }
}

export async function getProjects(search?: string) {
  const supabase = getSupabase();
  let query = supabase
    .from('projects')
    .select('*, timeline_events(count)')
    .order('updated_at', { ascending: false });

  if (search) {
    query = query.or(`title_en.ilike.%${search}%,title_ar.ilike.%${search}%,company_name.ilike.%${search}%,slug.ilike.%${search}%`);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  return (data || []).map((p) => ({
    ...p,
    event_count: p.timeline_events?.[0]?.count || 0,
    timeline_events: undefined,
  }));
}

export async function getProjectById(id: string): Promise<ProjectFull> {
  const supabase = getSupabase();
  const { data: project, error } = await supabase
    .from('projects')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !project) throw Object.assign(new Error('Project not found'), { status: 404 });

  const [settings, theme, categories, tags, events, deptMediaResult] = await Promise.all([
    supabase.from('project_settings').select('*').eq('project_id', id).single(),
    project.theme_id
      ? supabase.from('themes').select('*').eq('id', project.theme_id).single()
      : Promise.resolve({ data: null }),
    supabase.from('categories').select('*').eq('project_id', id).order('sort_order'),
    supabase.from('tags').select('*').eq('project_id', id),
    getProjectEvents(id),
    supabase.from('media_files').select('*').eq('project_id', id),
  ]);

  const deptMedia = (deptMediaResult.data || []).filter(
    (m: { category_id?: string | null; event_id?: string | null }) => m.category_id && !m.event_id
  );
  const categoriesWithMedia = (categories.data || []).map((cat: { id: string }) => {
    const media = deptMedia
      .filter((m: { category_id: string }) => m.category_id === cat.id)
      .map(normalizeMediaRecord);
    return {
      ...cat,
      images: media.filter((m: { media_type: string }) => m.media_type === 'image'),
      videos: media.filter((m: { media_type: string }) => m.media_type === 'video'),
    };
  });

  return normalizeProjectPayload({
    ...project,
    settings: settings.data || undefined,
    theme: theme.data,
    categories: categoriesWithMedia,
    tags: tags.data || [],
    events,
  });
}

export async function getProjectBySlug(slug: string, publishedOnly = true): Promise<ProjectFull> {
  const supabase = getSupabase();
  let query = supabase.from('projects').select('*').eq('slug', slug);
  if (publishedOnly) query = query.eq('status', 'published');

  const { data: project, error } = await query.single();
  if (error || !project) throw Object.assign(new Error('Timeline not found'), { status: 404 });

  return getProjectById(project.id);
}

async function getProjectEvents(projectId: string): Promise<EventWithMedia[]> {
  const supabase = getSupabase();
  const { data: events } = await supabase
    .from('timeline_events')
    .select('*')
    .eq('project_id', projectId)
    .order('sort_order');

  if (!events) return [];

  const eventIds = events.map((e) => e.id);
  const categoryIds = events.map((e) => e.category_id).filter(Boolean);

  const [categories, eventTags, mediaFiles] = await Promise.all([
    categoryIds.length
      ? supabase.from('categories').select('*').in('id', categoryIds)
      : Promise.resolve({ data: [] }),
    supabase.from('event_tags').select('event_id, tags(*)').in('event_id', eventIds),
    eventIds.length
      ? supabase.from('media_files').select('*').in('event_id', eventIds).order('sort_order')
      : Promise.resolve({ data: [] }),
  ]);

  const categoryMap = new Map((categories.data || []).map((c) => [c.id, c]));
  const tagsMap = new Map<string, unknown[]>();
  for (const et of eventTags.data || []) {
    const list = tagsMap.get(et.event_id) || [];
    list.push(et.tags);
    tagsMap.set(et.event_id, list);
  }

  const mediaMap = new Map<string, { images: unknown[]; videos: unknown[]; documents: unknown[]; audios: unknown[] }>();
  for (const m of mediaFiles.data || []) {
    const entry = mediaMap.get(m.event_id) || { images: [], videos: [], documents: [], audios: [] };
    if (m.media_type === 'image') entry.images.push(m);
    else if (m.media_type === 'video') entry.videos.push(m);
    else if (m.media_type === 'document') entry.documents.push(m);
    else if (m.media_type === 'audio') entry.audios.push(m);
    mediaMap.set(m.event_id, entry);
  }

  return events.map((event) => {
    const media = mediaMap.get(event.id);
    return {
      ...event,
      category: event.category_id ? categoryMap.get(event.category_id) : null,
      tags: tagsMap.get(event.id) || [],
      images: media?.images || [],
      videos: media?.videos || [],
      documents: media?.documents || [],
      audios: media?.audios || [],
    };
  });
}

export async function createProject(data: Record<string, unknown>) {
  const supabase = getSupabase();
  const slug = (data.slug as string) || (await generateUniqueSlug(data.title_en as string));

  const { data: theme } = await supabase
    .from('themes')
    .insert({
      name: `${data.title_en} Theme`,
      primary_color: '#2D1B4E',
      secondary_color: '#6B3FA0',
      background_color: '#0F0A1A',
      text_color: '#FFFFFF',
      accent_color: '#9D6FD9',
      font_family_en: 'Inter',
      font_family_ar: 'Cairo',
      animation_style: 'smooth',
    })
    .select()
    .single();

  const { data: project, error } = await supabase
    .from('projects')
    .insert({
      ...data,
      slug,
      theme_id: theme?.id,
      status: 'draft',
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  await supabase.from('project_settings').insert({
    project_id: project.id,
    autoplay_enabled: true,
    autoplay_interval_ms: 8000,
    default_language: 'en',
    orientation_preference: 'auto',
    show_shutter_branding: true,
    splash_enabled: false,
    cta_enabled: false,
  });

  await supabase.from('project_analytics').insert({
    project_id: project.id,
    page_views: 0,
    splash_starts: 0,
    cta_clicks: 0,
    language_en: 0,
    language_ar: 0,
    event_views: {},
  });
  return project;
}

export async function updateProject(id: string, data: Record<string, unknown>) {
  const supabase = getSupabase();
  if (data.slug) {
    data.slug = await generateUniqueSlug(data.slug as string, id);
  }

  const { data: project, error } = await supabase
    .from('projects')
    .update(data)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return project;
}

export async function deleteProject(id: string) {
  const supabase = getSupabase();
  const { data: media } = await supabase.from('media_files').select('file_name, thumbnail_url').eq('project_id', id);
  if (media?.length) {
    const paths = media.map((m) => m.file_name);
    await supabase.storage.from('timeline-media').remove(paths);
  }
  const { error } = await supabase.from('projects').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function duplicateProject(id: string) {
  const original = await getProjectById(id);
  const newProject = await createProject({
    title_en: `${original.title_en} (Copy)`,
    title_ar: original.title_ar,
    description_en: original.description_en,
    description_ar: original.description_ar,
    company_name: original.company_name,
    layout_style: original.layout_style,
  });

  if (original.settings) {
    const { project_id, id: _sid, ...settings } = original.settings;
    await getSupabase().from('project_settings').update(settings).eq('project_id', newProject.id);
  }

  if (original.theme) {
    const { id: _tid, ...themeData } = original.theme;
    const { data: newTheme } = await getSupabase().from('themes').insert(themeData).select().single();
    if (newTheme) {
      await getSupabase().from('projects').update({ theme_id: newTheme.id }).eq('id', newProject.id);
    }
  }

  for (const event of original.events || []) {
    const { id: _eid, project_id, tags, category, images, videos, documents, audios, ...eventData } = event;
    const { data: newEvent } = await getSupabase()
      .from('timeline_events')
      .insert({ ...eventData, project_id: newProject.id })
      .select()
      .single();

    if (newEvent && tags?.length) {
      const tagInserts = tags.map((t: { id: string }) => ({ event_id: newEvent.id, tag_id: t.id }));
      await getSupabase().from('event_tags').insert(tagInserts);
    }
  }

  return newProject;
}

export async function updateProjectSettings(projectId: string, data: Record<string, unknown>) {
  const supabase = getSupabase();
  const { data: settings, error } = await supabase
    .from('project_settings')
    .update(data)
    .eq('project_id', projectId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return settings;
}

export async function updateTheme(themeId: string, data: Record<string, unknown>) {
  const supabase = getSupabase();
  const { data: theme, error } = await supabase
    .from('themes')
    .update(data)
    .eq('id', themeId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return theme;
}

export async function searchProject(slug: string, query: string, lang: 'en' | 'ar') {
  const project = await getProjectBySlug(slug);
  const q = query.toLowerCase();

  const results = (project.events || []).filter((event) => {
    const title = lang === 'ar' ? event.title_ar : event.title_en;
    const desc = lang === 'ar' ? event.description_ar : event.description_en;
    const yearMatch = event.year?.toString().includes(q);
    const titleMatch = title?.toLowerCase().includes(q);
    const descMatch = desc?.toLowerCase().includes(q);
    const tagMatch = event.tags?.some((t) => {
      const name = lang === 'ar' ? t.name_ar : t.name_en;
      return name?.toLowerCase().includes(q);
    });
    const catMatch = event.category && (
      lang === 'ar'
        ? event.category.name_ar?.toLowerCase().includes(q)
        : event.category.name_en?.toLowerCase().includes(q)
    );
    return titleMatch || descMatch || yearMatch || tagMatch || catMatch;
  });

  return results;
}
