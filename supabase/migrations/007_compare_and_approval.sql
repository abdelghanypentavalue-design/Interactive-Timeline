-- Before/after compare slider on events
ALTER TABLE timeline_events
  ADD COLUMN IF NOT EXISTS compare_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS compare_before_media_id UUID REFERENCES media_files(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS compare_after_media_id UUID REFERENCES media_files(id) ON DELETE SET NULL;

-- Client approval status shown on preview links
ALTER TABLE project_settings
  ADD COLUMN IF NOT EXISTS client_approval_status VARCHAR(32)
    CHECK (client_approval_status IS NULL OR client_approval_status IN ('awaiting', 'changes_requested', 'approved'));
