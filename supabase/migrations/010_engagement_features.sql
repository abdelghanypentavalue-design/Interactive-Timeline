-- Presenter notes, impact banner, on-this-day, feedback ticker, sponsors

ALTER TABLE timeline_events
  ADD COLUMN IF NOT EXISTS speaker_notes_en TEXT,
  ADD COLUMN IF NOT EXISTS speaker_notes_ar TEXT;

ALTER TABLE project_settings
  ADD COLUMN IF NOT EXISTS impact_totals_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS on_this_day_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS feedback_ticker_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS sponsor_spotlight_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS sponsors_json TEXT DEFAULT '[]';
