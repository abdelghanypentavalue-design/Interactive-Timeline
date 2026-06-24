-- Company logo, showcase carousel & highlights reel

ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS company_logo_url TEXT;

ALTER TABLE project_settings
  ADD COLUMN IF NOT EXISTS featured_carousel_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS highlights_reel_enabled BOOLEAN NOT NULL DEFAULT false;
