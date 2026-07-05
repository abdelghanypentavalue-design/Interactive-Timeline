-- Premium engagement features batch

ALTER TABLE project_settings
  ADD COLUMN IF NOT EXISTS access_password_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS access_password VARCHAR(255),
  ADD COLUMN IF NOT EXISTS anniversary_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS anniversary_date DATE,
  ADD COLUMN IF NOT EXISTS anniversary_label_en VARCHAR(255),
  ADD COLUMN IF NOT EXISTS anniversary_label_ar VARCHAR(255),
  ADD COLUMN IF NOT EXISTS photo_wall_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS soundscapes_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS soundscape_url TEXT,
  ADD COLUMN IF NOT EXISTS daily_highlight_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS finale_lead_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS finale_lead_url TEXT,
  ADD COLUMN IF NOT EXISTS finale_lead_text_en VARCHAR(255),
  ADD COLUMN IF NOT EXISTS finale_lead_text_ar VARCHAR(255),
  ADD COLUMN IF NOT EXISTS sponsor_counter_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS sponsor_interstitial_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS offline_cache_enabled BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE timeline_events
  ADD COLUMN IF NOT EXISTS virtual_tour_url TEXT;

ALTER TABLE categories
  ADD COLUMN IF NOT EXISTS soundscape_url TEXT;

ALTER TABLE project_analytics
  ADD COLUMN IF NOT EXISTS lead_clicks INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS share_clicks INT NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS visitor_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  file_url TEXT NOT NULL,
  caption VARCHAR(255),
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_visitor_photos_project ON visitor_photos(project_id, status);
