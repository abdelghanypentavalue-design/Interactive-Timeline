CREATE TABLE IF NOT EXISTS client_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  event_id UUID REFERENCES timeline_events(id) ON DELETE SET NULL,
  reviewer_name VARCHAR(120) NOT NULL,
  comment TEXT NOT NULL,
  status VARCHAR(32) NOT NULL CHECK (status IN ('comment', 'approved', 'needs_changes')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_client_feedback_project ON client_feedback(project_id);
