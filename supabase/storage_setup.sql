-- Create storage bucket for timeline media
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'timeline-media',
  'timeline-media',
  true,
  524288000, -- 500MB limit
  ARRAY[
    'image/jpeg', 'image/png', 'image/webp', 'image/svg+xml',
    'video/mp4', 'video/quicktime', 'video/webm',
    'application/pdf',
    'audio/mpeg', 'audio/wav', 'audio/mp3'
  ]
) ON CONFLICT (id) DO NOTHING;

-- Public read access for timeline media
CREATE POLICY "Public read timeline media" ON storage.objects
  FOR SELECT USING (bucket_id = 'timeline-media');

-- Service role full access (handled by service role key on backend)
CREATE POLICY "Service role upload timeline media" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'timeline-media');

CREATE POLICY "Service role update timeline media" ON storage.objects
  FOR UPDATE USING (bucket_id = 'timeline-media');

CREATE POLICY "Service role delete timeline media" ON storage.objects
  FOR DELETE USING (bucket_id = 'timeline-media');
