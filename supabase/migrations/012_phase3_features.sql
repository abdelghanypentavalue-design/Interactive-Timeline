-- Phase 3: welcome card, audience paths, favorites recap, dwell analytics, audio stories, in-app reel

ALTER TABLE project_settings
  ADD COLUMN IF NOT EXISTS welcome_card_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS audience_paths_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS audience_paths_json TEXT,
  ADD COLUMN IF NOT EXISTS favorites_recap_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS in_app_reel_enabled BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE timeline_events
  ADD COLUMN IF NOT EXISTS audio_story_url TEXT;

ALTER TABLE project_analytics
  ADD COLUMN IF NOT EXISTS event_dwell_seconds JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS favorite_recap_count INT NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS favorite_recaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  event_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  recap_token VARCHAR(64) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_favorite_recaps_project ON favorite_recaps(project_id);
