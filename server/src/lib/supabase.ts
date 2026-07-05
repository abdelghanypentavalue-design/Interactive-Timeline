import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { config } from '../config.js';
import { localDb, type LocalDbClient } from './local-db.js';

let supabase: SupabaseClient | null = null;

export function isLocalMode(): boolean {
  return config.useLocalDb;
}

export function getDb(): SupabaseClient | LocalDbClient {
  if (config.useLocalDb) {
    return localDb as unknown as SupabaseClient;
  }
  return getSupabase();
}

export function getSupabase(): SupabaseClient {
  if (config.useLocalDb) {
    return localDb as unknown as SupabaseClient;
  }
  if (!supabase) {
    if (!config.supabase.url || !config.supabase.serviceRoleKey) {
      throw new Error(
        'Supabase configuration is missing. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env, or set USE_LOCAL_DB=true for local development.'
      );
    }
    supabase = createClient(config.supabase.url, config.supabase.serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return supabase;
}

export type LayoutStyle = 'horizontal' | 'vertical' | 'corporate' | 'exhibition' | 'museum' | 'story';
export type ProjectStatus = 'draft' | 'published';
export type MediaType = 'image' | 'video' | 'document' | 'audio';

export interface Admin {
  id: string;
  email: string;
  password_hash: string;
  created_at: string;
  updated_at: string;
}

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
}

export interface ProjectSettings {
  id: string;
  project_id: string;
  autoplay_enabled: boolean;
  autoplay_interval_ms: number;
  default_language: string;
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
  created_at: string;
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

export interface EventWithMedia extends TimelineEvent {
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
  events?: EventWithMedia[];
  event_count?: number;
}
