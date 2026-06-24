-- Shutter Studio Interactive Timeline Platform
-- Production Database Schema

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ============================================================
-- ADMINS (Single admin only)
-- ============================================================
CREATE TABLE admins (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- THEMES
-- ============================================================
CREATE TABLE themes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL DEFAULT 'Default',
  primary_color VARCHAR(20) NOT NULL DEFAULT '#2D1B4E',
  secondary_color VARCHAR(20) NOT NULL DEFAULT '#6B3FA0',
  background_color VARCHAR(20) NOT NULL DEFAULT '#0F0A1A',
  text_color VARCHAR(20) NOT NULL DEFAULT '#FFFFFF',
  accent_color VARCHAR(20) NOT NULL DEFAULT '#9D6FD9',
  font_family_en VARCHAR(255) NOT NULL DEFAULT 'Inter',
  font_family_ar VARCHAR(255) NOT NULL DEFAULT 'Cairo',
  animation_style VARCHAR(50) NOT NULL DEFAULT 'smooth',
  custom_css TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- PROJECTS
-- ============================================================
CREATE TYPE layout_style AS ENUM (
  'horizontal',
  'vertical',
  'corporate',
  'exhibition',
  'museum',
  'story'
);

CREATE TYPE project_status AS ENUM ('draft', 'published');

CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug VARCHAR(255) NOT NULL UNIQUE,
  title_en VARCHAR(500) NOT NULL,
  title_ar VARCHAR(500) NOT NULL DEFAULT '',
  description_en TEXT DEFAULT '',
  description_ar TEXT DEFAULT '',
  company_name VARCHAR(255) NOT NULL,
  layout_style layout_style NOT NULL DEFAULT 'horizontal',
  status project_status NOT NULL DEFAULT 'draft',
  theme_id UUID REFERENCES themes(id) ON DELETE SET NULL,
  cover_image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_projects_slug ON projects(slug);
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_projects_company ON projects(company_name);

-- ============================================================
-- PROJECT SETTINGS
-- ============================================================
CREATE TABLE project_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  autoplay_enabled BOOLEAN NOT NULL DEFAULT true,
  autoplay_interval_ms INTEGER NOT NULL DEFAULT 8000,
  default_language VARCHAR(5) NOT NULL DEFAULT 'en',
  orientation_preference VARCHAR(20) NOT NULL DEFAULT 'auto',
  seo_title_en VARCHAR(500),
  seo_title_ar VARCHAR(500),
  seo_description_en TEXT,
  seo_description_ar TEXT,
  show_shutter_branding BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- CATEGORIES
-- ============================================================
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name_en VARCHAR(255) NOT NULL,
  name_ar VARCHAR(255) NOT NULL DEFAULT '',
  color VARCHAR(20) DEFAULT '#6B3FA0',
  icon VARCHAR(100),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_categories_project ON categories(project_id);

-- ============================================================
-- TAGS
-- ============================================================
CREATE TABLE tags (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name_en VARCHAR(255) NOT NULL,
  name_ar VARCHAR(255) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(project_id, name_en)
);

CREATE INDEX idx_tags_project ON tags(project_id);
CREATE INDEX idx_tags_name_en ON tags USING gin(name_en gin_trgm_ops);
CREATE INDEX idx_tags_name_ar ON tags USING gin(name_ar gin_trgm_ops);

-- ============================================================
-- TIMELINE EVENTS
-- ============================================================
CREATE TABLE timeline_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title_en VARCHAR(500) NOT NULL,
  title_ar VARCHAR(500) NOT NULL DEFAULT '',
  description_en TEXT DEFAULT '',
  description_ar TEXT DEFAULT '',
  year INTEGER,
  full_date DATE,
  cover_image_url TEXT,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  event_color VARCHAR(20) DEFAULT '#6B3FA0',
  is_featured BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_events_project ON timeline_events(project_id);
CREATE INDEX idx_events_sort ON timeline_events(project_id, sort_order);
CREATE INDEX idx_events_year ON timeline_events(year);
CREATE INDEX idx_events_featured ON timeline_events(project_id, is_featured);
CREATE INDEX idx_events_title_en ON timeline_events USING gin(title_en gin_trgm_ops);
CREATE INDEX idx_events_title_ar ON timeline_events USING gin(title_ar gin_trgm_ops);
CREATE INDEX idx_events_desc_en ON timeline_events USING gin(description_en gin_trgm_ops);
CREATE INDEX idx_events_desc_ar ON timeline_events USING gin(description_ar gin_trgm_ops);

-- ============================================================
-- EVENT TAGS (Many-to-Many)
-- ============================================================
CREATE TABLE event_tags (
  event_id UUID NOT NULL REFERENCES timeline_events(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (event_id, tag_id)
);

CREATE INDEX idx_event_tags_event ON event_tags(event_id);
CREATE INDEX idx_event_tags_tag ON event_tags(tag_id);

-- ============================================================
-- MEDIA FILES (Central registry)
-- ============================================================
CREATE TYPE media_type AS ENUM ('image', 'video', 'document', 'audio');

CREATE TABLE media_files (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  event_id UUID REFERENCES timeline_events(id) ON DELETE CASCADE,
  file_name VARCHAR(500) NOT NULL,
  original_name VARCHAR(500) NOT NULL,
  file_url TEXT NOT NULL,
  thumbnail_url TEXT,
  media_type media_type NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size BIGINT NOT NULL DEFAULT 0,
  width INTEGER,
  height INTEGER,
  duration_seconds NUMERIC(10,2),
  sort_order INTEGER NOT NULL DEFAULT 0,
  alt_en VARCHAR(500),
  alt_ar VARCHAR(500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_media_project ON media_files(project_id);
CREATE INDEX idx_media_event ON media_files(event_id);
CREATE INDEX idx_media_type ON media_files(media_type);

-- ============================================================
-- EVENT IMAGES
-- ============================================================
CREATE TABLE event_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES timeline_events(id) ON DELETE CASCADE,
  media_file_id UUID NOT NULL REFERENCES media_files(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_event_images_event ON event_images(event_id);

-- ============================================================
-- EVENT VIDEOS
-- ============================================================
CREATE TABLE event_videos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES timeline_events(id) ON DELETE CASCADE,
  media_file_id UUID NOT NULL REFERENCES media_files(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_event_videos_event ON event_videos(event_id);

-- ============================================================
-- EVENT DOCUMENTS
-- ============================================================
CREATE TABLE event_documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES timeline_events(id) ON DELETE CASCADE,
  media_file_id UUID NOT NULL REFERENCES media_files(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_event_documents_event ON event_documents(event_id);

-- ============================================================
-- EVENT AUDIOS
-- ============================================================
CREATE TABLE event_audios (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES timeline_events(id) ON DELETE CASCADE,
  media_file_id UUID NOT NULL REFERENCES media_files(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_event_audios_event ON event_audios(event_id);

-- ============================================================
-- LANGUAGES (Reference table)
-- ============================================================
CREATE TABLE languages (
  code VARCHAR(5) PRIMARY KEY,
  name_en VARCHAR(100) NOT NULL,
  name_ar VARCHAR(100) NOT NULL,
  direction VARCHAR(3) NOT NULL DEFAULT 'ltr',
  is_active BOOLEAN NOT NULL DEFAULT true
);

INSERT INTO languages (code, name_en, name_ar, direction) VALUES
  ('en', 'English', 'الإنجليزية', 'ltr'),
  ('ar', 'Arabic', 'العربية', 'rtl');

-- ============================================================
-- UPDATED_AT TRIGGER
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_admins_updated_at BEFORE UPDATE ON admins
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_themes_updated_at BEFORE UPDATE ON themes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_projects_updated_at BEFORE UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_project_settings_updated_at BEFORE UPDATE ON project_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_timeline_events_updated_at BEFORE UPDATE ON timeline_events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY (Public read for published projects)
-- ============================================================
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE timeline_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE themes ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_files ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read published projects" ON projects
  FOR SELECT USING (status = 'published');

CREATE POLICY "Public can read events of published projects" ON timeline_events
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM projects WHERE projects.id = timeline_events.project_id AND projects.status = 'published')
  );

CREATE POLICY "Public can read settings of published projects" ON project_settings
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM projects WHERE projects.id = project_settings.project_id AND projects.status = 'published')
  );

CREATE POLICY "Public can read themes" ON themes FOR SELECT USING (true);
CREATE POLICY "Public can read categories" ON categories FOR SELECT USING (true);
CREATE POLICY "Public can read tags" ON tags FOR SELECT USING (true);
CREATE POLICY "Public can read media" ON media_files FOR SELECT USING (true);
