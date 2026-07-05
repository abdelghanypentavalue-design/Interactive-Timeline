import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const layoutStyles = ['horizontal', 'vertical', 'corporate', 'exhibition', 'museum', 'story'] as const;

const mediaPathSchema = z.union([
  z.string().url(),
  z.string().regex(/^\//),
]);

export const createProjectSchema = z.object({
  title_en: z.string().min(1).max(500),
  title_ar: z.string().max(500).optional().default(''),
  description_en: z.string().optional().default(''),
  description_ar: z.string().optional().default(''),
  company_name: z.string().min(1).max(255),
  slug: z.string().min(1).max(255).regex(/^[a-z0-9-]+$/).optional(),
  layout_style: z.enum(layoutStyles).optional().default('horizontal'),
  theme_id: z.string().uuid().optional().nullable(),
  template_id: z.enum(['blank', 'corporate', 'museum', 'exhibition']).optional(),
});

export const updateProjectSchema = createProjectSchema.partial().extend({
  status: z.enum(['draft', 'published']).optional(),
  cover_image_url: mediaPathSchema.optional().nullable(),
  company_logo_url: mediaPathSchema.optional().nullable(),
});

export const projectSettingsSchema = z.object({
  autoplay_enabled: z.boolean().optional(),
  autoplay_interval_ms: z.number().int().min(3000).max(60000).optional(),
  default_language: z.enum(['en', 'ar']).optional(),
  orientation_preference: z.enum(['auto', 'landscape', 'portrait']).optional(),
  seo_title_en: z.string().max(500).optional().nullable(),
  seo_title_ar: z.string().max(500).optional().nullable(),
  seo_description_en: z.string().optional().nullable(),
  seo_description_ar: z.string().optional().nullable(),
  show_shutter_branding: z.boolean().optional(),
  splash_enabled: z.boolean().optional(),
  splash_title_en: z.string().max(500).optional().nullable(),
  splash_title_ar: z.string().max(500).optional().nullable(),
  splash_subtitle_en: z.string().optional().nullable(),
  splash_subtitle_ar: z.string().optional().nullable(),
  splash_button_en: z.string().max(100).optional().nullable(),
  splash_button_ar: z.string().max(100).optional().nullable(),
  cta_enabled: z.boolean().optional(),
  cta_text_en: z.string().max(255).optional().nullable(),
  cta_text_ar: z.string().max(255).optional().nullable(),
  cta_url: z.string().optional().nullable(),
  seo_og_image_url: z.string().optional().nullable(),
  featured_carousel_enabled: z.boolean().optional(),
  highlights_reel_enabled: z.boolean().optional(),
  scheduled_publish_at: z.string().optional().nullable(),
  client_approval_status: z.enum(['awaiting', 'changes_requested', 'approved']).optional().nullable(),
  finale_enabled: z.boolean().optional(),
  finale_title_en: z.string().max(500).optional().nullable(),
  finale_title_ar: z.string().max(500).optional().nullable(),
  finale_message_en: z.string().optional().nullable(),
  finale_message_ar: z.string().optional().nullable(),
  visitor_counter_enabled: z.boolean().optional(),
  visitor_counter_context_en: z.string().max(255).optional().nullable(),
  visitor_counter_context_ar: z.string().max(255).optional().nullable(),
  visitor_counter_offset: z.number().int().min(0).max(10000000).optional(),
  welcome_video_enabled: z.boolean().optional(),
  welcome_video_url: z.string().optional().nullable(),
  welcome_video_title_en: z.string().max(255).optional().nullable(),
  welcome_video_title_ar: z.string().max(255).optional().nullable(),
  welcome_video_skip_en: z.string().max(100).optional().nullable(),
  welcome_video_skip_ar: z.string().max(100).optional().nullable(),
  impact_totals_enabled: z.boolean().optional(),
  on_this_day_enabled: z.boolean().optional(),
  feedback_ticker_enabled: z.boolean().optional(),
  sponsor_spotlight_enabled: z.boolean().optional(),
  sponsors_json: z.string().optional().nullable(),
  access_password_enabled: z.boolean().optional(),
  access_password: z.string().max(255).optional().nullable(),
  anniversary_enabled: z.boolean().optional(),
  anniversary_date: z.string().optional().nullable(),
  anniversary_label_en: z.string().max(255).optional().nullable(),
  anniversary_label_ar: z.string().max(255).optional().nullable(),
  photo_wall_enabled: z.boolean().optional(),
  soundscapes_enabled: z.boolean().optional(),
  soundscape_url: z.string().optional().nullable(),
  daily_highlight_enabled: z.boolean().optional(),
  finale_lead_enabled: z.boolean().optional(),
  finale_lead_url: z.string().optional().nullable(),
  finale_lead_text_en: z.string().max(255).optional().nullable(),
  finale_lead_text_ar: z.string().max(255).optional().nullable(),
  sponsor_counter_enabled: z.boolean().optional(),
  sponsor_interstitial_enabled: z.boolean().optional(),
  offline_cache_enabled: z.boolean().optional(),
  welcome_card_enabled: z.boolean().optional(),
  audience_paths_enabled: z.boolean().optional(),
  audience_paths_json: z.string().optional().nullable(),
  favorites_recap_enabled: z.boolean().optional(),
  in_app_reel_enabled: z.boolean().optional(),
});

export const analyticsTrackSchema = z.object({
  type: z.enum([
    'page_view',
    'splash_start',
    'language_switch',
    'cta_click',
    'event_view',
    'lead_click',
    'share_click',
    'event_dwell',
  ]),
  event_id: z.string().optional(),
  language: z.enum(['en', 'ar']).optional(),
  dwell_seconds: z.number().int().min(1).max(600).optional(),
});

export const favoritesRecapSchema = z.object({
  email: z.string().email().max(255),
  event_ids: z.array(z.string().uuid()).min(1).max(20),
});

export const clientFeedbackSchema = z.object({
  reviewer_name: z.string().min(1).max(120),
  comment: z.string().min(1).max(2000),
  status: z.enum(['comment', 'approved', 'needs_changes']),
  event_id: z.string().uuid().optional().nullable(),
  media_id: z.string().uuid().optional().nullable(),
  media_label: z.string().max(255).optional().nullable(),
});

export const previewTokenQuerySchema = z.object({
  token: z.string().min(1),
});

export const themeSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  primary_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  secondary_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  background_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  text_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  accent_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  font_family_en: z.string().max(255).optional(),
  font_family_ar: z.string().max(255).optional(),
  animation_style: z.enum(['smooth', 'fade', 'slide', 'zoom', 'none']).optional(),
  custom_css: z.string().optional().nullable(),
});

export const createEventSchema = z.object({
  title_en: z.string().min(1).max(500),
  title_ar: z.string().max(500).optional().default(''),
  description_en: z.string().optional().default(''),
  description_ar: z.string().optional().default(''),
  year: z.number().int().min(-10000).max(10000).optional().nullable(),
  full_date: z.string().optional().nullable(),
  cover_image_url: z.string().url().optional().nullable(),
  category_id: z.string().uuid().optional().nullable(),
  event_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional().default('#6B3FA0'),
  is_featured: z.boolean().optional().default(false),
  sort_order: z.number().int().optional(),
  tag_ids: z.array(z.string().uuid()).optional().default([]),
  compare_enabled: z.boolean().optional().default(false),
  compare_before_media_id: z.string().uuid().optional().nullable(),
  compare_after_media_id: z.string().uuid().optional().nullable(),
  stat_value: z.string().max(50).optional().nullable(),
  stat_label_en: z.string().max(120).optional().nullable(),
  stat_label_ar: z.string().max(120).optional().nullable(),
  speaker_notes_en: z.string().optional().nullable(),
  speaker_notes_ar: z.string().optional().nullable(),
  virtual_tour_url: z.string().optional().nullable(),
  audio_story_url: z.string().optional().nullable(),
});

export const updateMediaSchema = z.object({
  client_downloadable: z.boolean().optional(),
});

export const updateEventSchema = createEventSchema.partial();

export const createCategorySchema = z.object({
  name_en: z.string().min(1).max(255),
  name_ar: z.string().max(255).optional().default(''),
  description_en: z.string().optional().default(''),
  description_ar: z.string().optional().default(''),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional().default('#6B3FA0'),
  icon: z.string().max(100).optional().nullable(),
  sort_order: z.number().int().optional().default(0),
  soundscape_url: z.string().optional().nullable(),
});

export const updateCategorySchema = createCategorySchema.partial();

export const createTagSchema = z.object({
  name_en: z.string().min(1).max(255),
  name_ar: z.string().max(255).optional().default(''),
});

export const searchSchema = z.object({
  q: z.string().min(1).max(200),
  lang: z.enum(['en', 'ar']).optional().default('en'),
});

export const reorderSchema = z.object({
  items: z.array(z.object({
    id: z.string().uuid(),
    sort_order: z.number().int(),
  })),
});

export const uuidParamSchema = z.object({
  id: z.string().uuid(),
});

export const projectIdParamSchema = z.object({
  projectId: z.string().uuid(),
});

export const eventIdParamSchema = z.object({
  projectId: z.string().uuid(),
  eventId: z.string().uuid(),
});

export const categoryIdParamSchema = z.object({
  projectId: z.string().uuid(),
  categoryId: z.string().uuid(),
});

export const mediaIdParamSchema = z.object({
  mediaId: z.string().uuid(),
});

export const slugParamSchema = z.object({
  slug: z.string().min(1).max(255),
});
