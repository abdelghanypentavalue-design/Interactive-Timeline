-- Pin client feedback to a specific media item

ALTER TABLE client_feedback
  ADD COLUMN IF NOT EXISTS media_id UUID REFERENCES media_files(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS media_label VARCHAR(255);
