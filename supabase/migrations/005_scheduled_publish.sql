-- Scheduled auto-publish for draft timelines

ALTER TABLE project_settings
  ADD COLUMN IF NOT EXISTS scheduled_publish_at TIMESTAMPTZ;
