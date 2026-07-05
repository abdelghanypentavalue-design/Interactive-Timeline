import slugify from 'slugify';
import { randomUUID } from 'crypto';
import { getSupabase, type ProjectFull, type EventWithMedia, type MediaFile } from '../lib/supabase.js';
import { normalizeMediaUrl } from '../lib/media-url.js';
import { getTemplate, PROJECT_TEMPLATES } from '../lib/project-templates.js';
import * as eventService from './event.service.js';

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

  await maybeAutoPublishProject(id);
  const { data: refreshed } = await supabase.from('projects').select('*').eq('id', id).single();
  const projectRow = refreshed || project;

  const [settings, theme, categories, tags, events, deptMediaResult] = await Promise.all([
    supabase.from('project_settings').select('*').eq('project_id', id).single(),
    projectRow.theme_id
      ? supabase.from('themes').select('*').eq('id', projectRow.theme_id).single()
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

  let settingsData = settings.data || undefined;
  if (settingsData && !settingsData.preview_token) {
    const preview_token = generatePreviewToken();
    await supabase.from('project_settings').update({ preview_token }).eq('project_id', id);
    settingsData = { ...settingsData, preview_token };
  }

  return normalizeProjectPayload({
    ...projectRow,
    settings: settingsData,
    theme: theme.data,
    categories: categoriesWithMedia,
    tags: tags.data || [],
    events,
  });
}

export async function maybeAutoPublishProject(projectId: string) {
  const supabase = getSupabase();
  const { data: project } = await supabase.from('projects').select('status').eq('id', projectId).single();
  if (!project || project.status === 'published') return;

  const { data: settings } = await supabase
    .from('project_settings')
    .select('scheduled_publish_at')
    .eq('project_id', projectId)
    .single();

  const scheduled = settings?.scheduled_publish_at as string | null | undefined;
  if (!scheduled || new Date(scheduled) > new Date()) return;

  await supabase
    .from('projects')
    .update({ status: 'published', updated_at: new Date().toISOString() })
    .eq('id', projectId);
  await supabase.from('project_settings').update({ scheduled_publish_at: null }).eq('project_id', projectId);
}

export async function getProjectBySlug(slug: string, publishedOnly = true): Promise<ProjectFull> {
  const supabase = getSupabase();
  const { data: project, error } = await supabase.from('projects').select('*').eq('slug', slug).single();
  if (error || !project) throw Object.assign(new Error('Timeline not found'), { status: 404 });

  await maybeAutoPublishProject(project.id as string);

  if (publishedOnly) {
    const { data: refreshed } = await supabase.from('projects').select('status').eq('id', project.id).single();
    if (refreshed?.status !== 'published') {
      throw Object.assign(new Error('Timeline not found'), { status: 404 });
    }
  }

  return getProjectById(project.id as string);
}

export function generatePreviewToken(): string {
  return randomUUID().replace(/-/g, '');
}

export async function regeneratePreviewToken(projectId: string): Promise<string> {
  const preview_token = generatePreviewToken();
  const supabase = getSupabase();
  const { error } = await supabase
    .from('project_settings')
    .update({ preview_token })
    .eq('project_id', projectId);
  if (error) throw new Error(error.message);
  return preview_token;
}

export async function getProjectPreviewByToken(slug: string, token: string): Promise<ProjectFull> {
  const supabase = getSupabase();
  const { data: project, error } = await supabase.from('projects').select('id').eq('slug', slug).single();
  if (error || !project) throw Object.assign(new Error('Timeline not found'), { status: 404 });

  const { data: settings } = await supabase
    .from('project_settings')
    .select('preview_token')
    .eq('project_id', project.id)
    .single();

  if (!settings?.preview_token || settings.preview_token !== token) {
    throw Object.assign(new Error('Invalid or expired preview link'), { status: 403 });
  }

  return getProjectById(project.id as string);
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

export async function listProjectTemplates() {
  return PROJECT_TEMPLATES.map(({ id, name, description, layout_style }) => ({
    id,
    name,
    description,
    layout_style,
  }));
}

export async function createProject(data: Record<string, unknown>) {
  const templateId = data.template_id as string | undefined;
  delete data.template_id;
  const template = getTemplate(templateId) ?? getTemplate('blank')!;

  const supabase = getSupabase();
  const slug = (data.slug as string) || (await generateUniqueSlug(data.title_en as string));

  const { data: theme, error: themeError } = await supabase
    .from('themes')
    .insert({
      name: `${data.title_en} Theme`,
      ...template.theme,
    })
    .select()
    .single();

  if (themeError) throw new Error(themeError.message);

  const { data: project, error } = await supabase
    .from('projects')
    .insert({
      ...data,
      slug,
      layout_style: template.layout_style,
      theme_id: theme?.id,
      status: 'draft',
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  const { error: settingsError } = await supabase.from('project_settings').insert({
    project_id: project.id,
    autoplay_enabled: template.settings.autoplay_enabled ?? true,
    autoplay_interval_ms: 8000,
    default_language: 'en',
    orientation_preference: 'auto',
    show_shutter_branding: true,
    splash_enabled: template.settings.splash_enabled ?? false,
    cta_enabled: false,
    featured_carousel_enabled: template.settings.featured_carousel_enabled ?? false,
    highlights_reel_enabled: template.settings.highlights_reel_enabled ?? false,
    preview_token: generatePreviewToken(),
  });

  if (settingsError) throw new Error(`Failed to create project settings: ${settingsError.message}`);

  const { error: analyticsError } = await supabase.from('project_analytics').insert({
    project_id: project.id,
    page_views: 0,
    splash_starts: 0,
    cta_clicks: 0,
    language_en: 0,
    language_ar: 0,
    event_views: {},
  });

  if (analyticsError) throw new Error(`Failed to create project analytics: ${analyticsError.message}`);

  const categoryIds: string[] = [];
  for (const cat of template.categories || []) {
    const created = await eventService.createCategory(project.id as string, cat as Record<string, unknown>);
    categoryIds.push(created.id as string);
  }

  for (const [i, ev] of (template.events || []).entries()) {
    const { category_index, ...eventData } = ev;
    await eventService.createEvent(project.id as string, {
      ...eventData,
      category_id: category_index != null ? categoryIds[category_index] ?? null : null,
      sort_order: i,
    });
  }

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

  const { data: events } = await supabase.from('timeline_events').select('id').eq('project_id', id);
  const eventIds = (events || []).map((e) => e.id as string);

  if (eventIds.length) {
    await supabase.from('event_tags').delete().in('event_id', eventIds);
    await supabase.from('event_images').delete().in('event_id', eventIds);
    await supabase.from('event_videos').delete().in('event_id', eventIds);
    await supabase.from('event_documents').delete().in('event_id', eventIds);
    await supabase.from('event_audios').delete().in('event_id', eventIds);
    await supabase.from('timeline_events').delete().eq('project_id', id);
  }

  await supabase.from('media_files').delete().eq('project_id', id);
  await supabase.from('categories').delete().eq('project_id', id);
  await supabase.from('tags').delete().eq('project_id', id);
  await supabase.from('project_settings').delete().eq('project_id', id);
  await supabase.from('project_analytics').delete().eq('project_id', id);
  await supabase.from('client_feedback').delete().eq('project_id', id);

  const { data: project } = await supabase.from('projects').select('theme_id').eq('id', id).single();
  const { error } = await supabase.from('projects').delete().eq('id', id);
  if (error) throw new Error(error.message);

  if (project?.theme_id) {
    await supabase.from('themes').delete().eq('id', project.theme_id);
  }
}

export async function duplicateProject(id: string) {
  const original = await getProjectById(id);
  const bundle = await exportProjectBundle(id);
  if (!bundle.project) {
    throw Object.assign(new Error('Project not found'), { status: 404 });
  }
  bundle.project.title_en = `${original.title_en} (Copy)`;
  bundle.project.slug = await generateUniqueSlug(`${original.slug}-copy`);
  return importProjectBundle(bundle);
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

  const events = (project.events || []).filter((event) => {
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

  const departments = (project.categories || []).filter((cat) => {
    const nameEn = cat.name_en?.toLowerCase() || '';
    const nameAr = cat.name_ar?.toLowerCase() || '';
    const descEn = cat.description_en?.toLowerCase() || '';
    const descAr = cat.description_ar?.toLowerCase() || '';
    return (
      nameEn.includes(q) ||
      nameAr.includes(q) ||
      descEn.includes(q) ||
      descAr.includes(q)
    );
  });

  return { events, departments };
}

export async function exportProjectBundle(id: string) {
  const project = await getProjectById(id);
  return {
    version: 1,
    exported_at: new Date().toISOString(),
    project,
  };
}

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
      file_url: normalizeMediaUrl(rest.file_url as string),
      thumbnail_url: rest.thumbnail_url ? normalizeMediaUrl(rest.thumbnail_url as string) : null,
    })
    .select()
    .single();

  if (error || !row) throw new Error(error?.message || 'Failed to clone media');

  if (eventId) {
    await eventService.linkMediaToEvent(
      eventId,
      row.id as string,
      row.media_type as 'image' | 'video' | 'document' | 'audio'
    );
  } else if (categoryId) {
    await eventService.linkMediaToCategory(categoryId, row.id as string);
  }

  return row;
}

export async function importProjectBundle(bundle: { version?: number; project?: ProjectFull }) {
  const src = bundle?.project;
  if (!src?.title_en || !src?.company_name) {
    throw Object.assign(new Error('Invalid export file: missing project data'), { status: 400 });
  }

  const slug = await generateUniqueSlug(src.slug || `${src.title_en}-import`);

  const newProject = await createProject({
    title_en: src.title_en,
    title_ar: src.title_ar || '',
    description_en: src.description_en || '',
    description_ar: src.description_ar || '',
    company_name: src.company_name,
    layout_style: src.layout_style || 'horizontal',
    slug,
  });

  await updateProject(newProject.id as string, {
    cover_image_url: src.cover_image_url,
    company_logo_url: src.company_logo_url,
    status: 'draft',
  });

  if (src.settings) {
    const { id: _sid, project_id: _pid, preview_token: _pt, ...settings } = src.settings;
    await updateProjectSettings(newProject.id as string, {
      ...settings,
      preview_token: generatePreviewToken(),
    } as Record<string, unknown>);
  }

  if (src.theme) {
    const supabase = getSupabase();
    const { id: _tid, ...themeData } = src.theme;
    const { data: newTheme } = await supabase.from('themes').insert(themeData).select().single();
    if (newTheme) {
      await supabase.from('projects').update({ theme_id: newTheme.id }).eq('id', newProject.id);
    }
  }

  const categoryMap = new Map<string, string>();
  type CategoryWithMedia = import('../lib/supabase.js').Category & {
    images?: MediaFile[];
    videos?: MediaFile[];
  };
  for (const cat of (src.categories || []) as CategoryWithMedia[]) {
    const { id: _cid, project_id: _pid, images, videos, ...catData } = cat;
    const created = await eventService.createCategory(newProject.id as string, catData as Record<string, unknown>);
    categoryMap.set(cat.id, created.id as string);

    for (const m of [...(images || []), ...(videos || [])]) {
      await cloneMediaRecord(newProject.id as string, m as MediaFile, null, created.id as string);
    }
  }

  const tagMap = new Map<string, string>();
  for (const tag of src.tags || []) {
    const { id: _tid, project_id: _pid, ...tagData } = tag;
    const created = await eventService.createTag(newProject.id as string, tagData as Record<string, unknown>);
    tagMap.set(tag.id, created.id as string);
  }

  for (const event of src.events || []) {
    const {
      id: _oldEventId,
      project_id: _pid,
      tags,
      category,
      images,
      videos,
      documents,
      audios,
      ...eventData
    } = event;

    const mappedCategory = eventData.category_id
      ? categoryMap.get(eventData.category_id as string) || null
      : null;

    const created = await eventService.createEvent(newProject.id as string, {
      ...eventData,
      category_id: mappedCategory,
      tag_ids: (tags || [])
        .map((t: { id: string }) => tagMap.get(t.id))
        .filter(Boolean) as string[],
    });

    const newEventId = created.id as string;
    const allMedia = [
      ...(images || []),
      ...(videos || []),
      ...(documents || []),
      ...(audios || []),
    ] as MediaFile[];

    for (const m of allMedia) {
      await cloneMediaRecord(newProject.id as string, m, newEventId, null);
    }
  }

  return getProjectById(newProject.id as string);
}
