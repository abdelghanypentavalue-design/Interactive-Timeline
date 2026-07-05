-- Live visitor counter, CEO welcome video, social reel settings

ALTER TABLE project_settings
  ADD COLUMN IF NOT EXISTS visitor_counter_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS visitor_counter_context_en VARCHAR(255),
  ADD COLUMN IF NOT EXISTS visitor_counter_context_ar VARCHAR(255),
  ADD COLUMN IF NOT EXISTS visitor_counter_offset INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS welcome_video_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS welcome_video_url TEXT,
  ADD COLUMN IF NOT EXISTS welcome_video_title_en VARCHAR(255),
  ADD COLUMN IF NOT EXISTS welcome_video_title_ar VARCHAR(255),
  ADD COLUMN IF NOT EXISTS welcome_video_skip_en VARCHAR(100),
  ADD COLUMN IF NOT EXISTS welcome_video_skip_ar VARCHAR(100);
