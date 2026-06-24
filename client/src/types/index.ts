export type LayoutStyle = 'horizontal' | 'vertical' | 'corporate' | 'exhibition' | 'museum' | 'story';
export type ProjectStatus = 'draft' | 'published';
export type MediaType = 'image' | 'video' | 'document' | 'audio';
export type Language = 'en' | 'ar';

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
}

export interface ProjectAnalytics {
  project_id: string;
  page_views: number;
  splash_starts: number;
  cta_clicks: number;
  language_en: number;
  language_ar: number;
  event_views: Record<string, number>;
  updated_at: string;
}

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
  obj: { title_en?: string; title_ar?: string; description_en?: string; description_ar?: string; name_en?: string; name_ar?: string },
  field: 'title' | 'description' | 'name',
  lang: Language
): string {
  const key = `${field}_${lang}` as 'title_en' | 'title_ar' | 'description_en' | 'description_ar' | 'name_en' | 'name_ar';
  const value = obj[key];
  if (typeof value === 'string' && value) return value;
  const fallbackKey = `${field}_en` as 'title_en' | 'description_en' | 'name_en';
  return obj[fallbackKey] || '';
}
