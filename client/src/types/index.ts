export type LayoutStyle = 'horizontal' | 'vertical' | 'corporate' | 'exhibition' | 'museum' | 'story';
export type ProjectStatus = 'draft' | 'published';
export type MediaType = 'image' | 'video' | 'document' | 'audio';
export type Language = 'en' | 'ar';
export type ClientApprovalStatus = 'awaiting' | 'changes_requested' | 'approved';

export interface Theme {
  id: string;
  name: string;
  primary_color: string;
  secondary_color: string;
  background_color: string;
  text_color: string;
  accent_color: string;
  font_family_en: string;
  font_family_ar: string;
  animation_style: string;
  custom_css: string | null;
}

export interface Project {
  id: string;
  slug: string;
  title_en: string;
  title_ar: string;
  description_en: string;
  description_ar: string;
  company_name: string;
  layout_style: LayoutStyle;
  status: ProjectStatus;
  theme_id: string | null;
  cover_image_url: string | null;
  company_logo_url?: string | null;
  created_at: string;
  updated_at: string;
  event_count?: number;
}

export interface ProjectSettings {
  id: string;
  project_id: string;
  autoplay_enabled: boolean;
  autoplay_interval_ms: number;
  default_language: Language;
  orientation_preference: string;
  seo_title_en: string | null;
  seo_title_ar: string | null;
  seo_description_en: string | null;
  seo_description_ar: string | null;
  show_shutter_branding: boolean;
  splash_enabled?: boolean;
  splash_title_en?: string | null;
  splash_title_ar?: string | null;
  splash_subtitle_en?: string | null;
  splash_subtitle_ar?: string | null;
  splash_button_en?: string | null;
  splash_button_ar?: string | null;
  cta_enabled?: boolean;
  cta_text_en?: string | null;
  cta_text_ar?: string | null;
  cta_url?: string | null;
  seo_og_image_url?: string | null;
  featured_carousel_enabled?: boolean;
  highlights_reel_enabled?: boolean;
  preview_token?: string;
  scheduled_publish_at?: string | null;
  client_approval_status?: ClientApprovalStatus | null;
  finale_enabled?: boolean;
  finale_title_en?: string | null;
  finale_title_ar?: string | null;
  finale_message_en?: string | null;
  finale_message_ar?: string | null;
  visitor_counter_enabled?: boolean;
  visitor_counter_context_en?: string | null;
  visitor_counter_context_ar?: string | null;
  visitor_counter_offset?: number;
  welcome_video_enabled?: boolean;
  welcome_video_url?: string | null;
  welcome_video_title_en?: string | null;
  welcome_video_title_ar?: string | null;
  welcome_video_skip_en?: string | null;
  welcome_video_skip_ar?: string | null;
  impact_totals_enabled?: boolean;
  on_this_day_enabled?: boolean;
  feedback_ticker_enabled?: boolean;
  sponsor_spotlight_enabled?: boolean;
  sponsors_json?: string | null;
  access_password_enabled?: boolean;
  access_password?: string | null;
  anniversary_enabled?: boolean;
  anniversary_date?: string | null;
  anniversary_label_en?: string | null;
  anniversary_label_ar?: string | null;
  photo_wall_enabled?: boolean;
  soundscapes_enabled?: boolean;
  soundscape_url?: string | null;
  daily_highlight_enabled?: boolean;
  finale_lead_enabled?: boolean;
  finale_lead_url?: string | null;
  finale_lead_text_en?: string | null;
  finale_lead_text_ar?: string | null;
  sponsor_counter_enabled?: boolean;
  sponsor_interstitial_enabled?: boolean;
  offline_cache_enabled?: boolean;
  welcome_card_enabled?: boolean;
  audience_paths_enabled?: boolean;
  audience_paths_json?: string | null;
  favorites_recap_enabled?: boolean;
  in_app_reel_enabled?: boolean;
}

export interface VisitorPhoto {
  id: string;
  project_id: string;
  file_url: string;
  caption: string | null;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface ProjectAnalytics {
  project_id: string;
  page_views: number;
  splash_starts: number;
  cta_clicks: number;
  language_en: number;
  language_ar: number;
  event_views: Record<string, number>;
  lead_clicks?: number;
  share_clicks?: number;
  event_dwell_seconds?: Record<string, number>;
  favorite_recap_count?: number;
  updated_at: string;
}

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

export interface ProjectTemplateSummary {
  id: string;
  name: string;
  description: string;
  layout_style: LayoutStyle;
}

export type ProjectTemplateId = 'blank' | 'corporate' | 'museum' | 'exhibition';

export interface Category {
  id: string;
  project_id: string;
  name_en: string;
  name_ar: string;
  description_en?: string;
  description_ar?: string;
  color: string;
  icon: string | null;
  sort_order: number;
  soundscape_url?: string | null;
  images?: MediaFile[];
  videos?: MediaFile[];
}

export interface Tag {
  id: string;
  project_id: string;
  name_en: string;
  name_ar: string;
}

export interface MediaFile {
  id: string;
  project_id: string;
  event_id: string | null;
  category_id?: string | null;
  file_name: string;
  original_name: string;
  file_url: string;
  thumbnail_url: string | null;
  media_type: MediaType;
  mime_type: string;
  file_size: number;
  width: number | null;
  height: number | null;
  duration_seconds: number | null;
  sort_order: number;
  alt_en: string | null;
  alt_ar: string | null;
  client_downloadable?: boolean;
}

export interface TimelineEvent {
  id: string;
  project_id: string;
  title_en: string;
  title_ar: string;
  description_en: string;
  description_ar: string;
  year: number | null;
  full_date: string | null;
  cover_image_url: string | null;
  category_id: string | null;
  event_color: string;
  is_featured: boolean;
  sort_order: number;
  compare_enabled?: boolean;
  compare_before_media_id?: string | null;
  compare_after_media_id?: string | null;
  stat_value?: string | null;
  stat_label_en?: string | null;
  stat_label_ar?: string | null;
  speaker_notes_en?: string | null;
  speaker_notes_ar?: string | null;
  virtual_tour_url?: string | null;
  audio_story_url?: string | null;
  category?: Category | null;
  tags?: Tag[];
  images?: MediaFile[];
  videos?: MediaFile[];
  documents?: MediaFile[];
  audios?: MediaFile[];
}

export interface ProjectFull extends Project {
  settings?: ProjectSettings;
  theme?: Theme | null;
  categories?: Category[];
  tags?: Tag[];
  events?: TimelineEvent[];
}

export interface Admin {
  id: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  admin: Admin;
}

export const LAYOUT_LABELS: Record<LayoutStyle, string> = {
  horizontal: 'Horizontal Timeline',
  vertical: 'Vertical Timeline',
  corporate: 'Modern Corporate',
  exhibition: 'Exhibition Timeline',
  museum: 'Museum Timeline',
  story: 'Story Journey',
};

export function getLocalizedField(
  obj: object,
  field: 'title' | 'description' | 'name' | 'stat_label' | 'speaker_notes',
  lang: Language
): string {
  const record = obj as Record<string, string | undefined | null>;
  const key = `${field}_${lang}`;
  const value = record[key];
  if (typeof value === 'string' && value) return value;
  const fallback = record[`${field}_en`];
  return typeof fallback === 'string' ? fallback : '';
}
