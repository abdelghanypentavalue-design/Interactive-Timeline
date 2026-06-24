-- Marketing features: splash screen, CTA, social preview, analytics

ALTER TABLE project_settings
  ADD COLUMN IF NOT EXISTS splash_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS splash_title_en VARCHAR(500),
  ADD COLUMN IF NOT EXISTS splash_title_ar VARCHAR(500),
  ADD COLUMN IF NOT EXISTS splash_subtitle_en TEXT,
  ADD COLUMN IF NOT EXISTS splash_subtitle_ar TEXT,
  ADD COLUMN IF NOT EXISTS splash_button_en VARCHAR(100) DEFAULT 'Start Journey',
  ADD COLUMN IF NOT EXISTS splash_button_ar VARCHAR(100) DEFAULT 'ابدأ الرحلة',
  ADD COLUMN IF NOT EXISTS cta_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS cta_text_en VARCHAR(255),
  ADD COLUMN IF NOT EXISTS cta_text_ar VARCHAR(255),
  ADD COLUMN IF NOT EXISTS cta_url TEXT,
  ADD COLUMN IF NOT EXISTS seo_og_image_url TEXT;

CREATE TABLE IF NOT EXISTS project_analytics (
  project_id UUID PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
  page_views INTEGER NOT NULL DEFAULT 0,
  splash_starts INTEGER NOT NULL DEFAULT 0,
  cta_clicks INTEGER NOT NULL DEFAULT 0,
  language_en INTEGER NOT NULL DEFAULT 0,
  language_ar INTEGER NOT NULL DEFAULT 0,
  event_views JSONB NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
