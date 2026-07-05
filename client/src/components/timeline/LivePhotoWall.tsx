import { useEffect, useState, useRef } from 'react';
import { Camera, Upload } from 'lucide-react';
import type { Theme, Language, VisitorPhoto } from '../../types';
import { api } from '../../lib/api';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import styles from './LivePhotoWall.module.css';

interface Props {
  slug: string;
  theme: Theme;
  language: Language;
}

export default function LivePhotoWall({ slug, theme, language }: Props) {
  const [photos, setPhotos] = useState<VisitorPhoto[]>([]);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const t = (en: string, ar: string) => (language === 'ar' ? ar : en);

  const load = () => {
    api.public.getVisitorPhotos(slug).then(setPhotos).catch(() => setPhotos([]));
  };

  useEffect(() => {
    load();
    const timer = window.setInterval(load, 30_000);
    return () => window.clearInterval(timer);
  }, [slug]);

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setMsg('');
    try {
      await api.public.uploadVisitorPhoto(slug, file);
      setMsg(t('Thanks! Your photo is pending approval.', 'شكراً! صورتك قيد المراجعة.'));
      load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <section className={styles.section} style={{ borderColor: `${theme.accent_color}33` }}>
      <div className={styles.header}>
        <Camera size={18} style={{ color: theme.accent_color }} />
        <h3>{t('Live visitor wall', 'جدار الزوار')}</h3>
        <button
          type="button"
          className={styles.uploadBtn}
          style={{ background: theme.primary_color }}
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          <Upload size={14} />
          {uploading ? t('Uploading...', 'جاري الرفع...') : t('Add photo', 'أضف صورة')}
        </button>
        <input ref={inputRef} type="file" accept="image/*" hidden onChange={onFile} />
      </div>
      {msg && <p className={styles.msg}>{msg}</p>}
      {photos.length > 0 ? (
        <div className={styles.grid}>
          {photos.map((p) => (
            <img key={p.id} src={resolveMediaUrl(p.file_url)} alt={p.caption || ''} loading="lazy" />
          ))}
        </div>
      ) : (
        <p className={styles.empty}>{t('Be the first to share a moment!', 'كن أول من يشارك لحظة!')}</p>
      )}
    </section>
  );
}
