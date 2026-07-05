-- Impact stats, journey finale, client-downloadable media

ALTER TABLE timeline_events
  ADD COLUMN IF NOT EXISTS stat_value VARCHAR(50),
  ADD COLUMN IF NOT EXISTS stat_label_en VARCHAR(120),
  ADD COLUMN IF NOT EXISTS stat_label_ar VARCHAR(120);

ALTER TABLE project_settings
  ADD COLUMN IF NOT EXISTS finale_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS finale_title_en VARCHAR(500),
  ADD COLUMN IF NOT EXISTS finale_title_ar VARCHAR(500),
  ADD COLUMN IF NOT EXISTS finale_message_en TEXT,
  ADD COLUMN IF NOT EXISTS finale_message_ar TEXT;

ALTER TABLE media_files
  ADD COLUMN IF NOT EXISTS client_downloadable BOOLEAN NOT NULL DEFAULT false;
