import { useState } from 'react';
import { Mail, X, Check, Copy } from 'lucide-react';
import type { Theme, Language } from '../../types';
import { getFavorites } from '../../lib/timelineEngagement';
import { api } from '../../lib/api';
import styles from './FavoritesRecap.module.css';

interface Props {
  slug: string;
  theme: Theme;
  language: Language;
  onClose: () => void;
}

export default function FavoritesRecap({ slug, theme, language, onClose }: Props) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [recapUrl, setRecapUrl] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const favorites = getFavorites(slug);
  const t = (en: string, ar: string) => (language === 'ar' ? ar : en);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !favorites.length) return;
    setLoading(true);
    setError('');
    try {
      const result = await api.public.submitFavoritesRecap(slug, email.trim(), favorites);
      const fullUrl = `${window.location.origin}${result.recap_url}`;
      setRecapUrl(fullUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save recap');
    } finally {
      setLoading(false);
    }
  };

  const copyLink = async () => {
    if (!recapUrl) return;
    await navigator.clipboard.writeText(recapUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!favorites.length) return null;

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true">
      <div className={styles.card} style={{ borderColor: `${theme.accent_color}44`, color: theme.text_color }}>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        <Mail size={28} style={{ color: theme.accent_color }} />
        <h2>{t('Save your favorite moments', 'احفظ لحظاتك المفضلة')}</h2>
        <p className={styles.hint}>
          {t(
            `We'll create a personal link with your ${favorites.length} saved moments.`,
            `سننشئ رابطاً شخصياً يتضمن ${favorites.length} لحظة محفوظة.`
          )}
        </p>

        {recapUrl ? (
          <div className={styles.success}>
            <Check size={18} style={{ color: theme.accent_color }} />
            <p>{t('Your recap link is ready!', 'رابط ملخصك جاهز!')}</p>
            <div className={styles.linkRow}>
              <input readOnly value={recapUrl} className={styles.linkInput} />
              <button type="button" className={styles.copyBtn} onClick={copyLink}>
                {copied ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit}>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('your@email.com', 'بريدك@example.com')}
              className={styles.input}
            />
            {error && <p className={styles.error}>{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className={styles.submit}
              style={{ background: theme.accent_color }}
            >
              {loading ? t('Saving...', 'جاري الحفظ...') : t('Get my recap link', 'احصل على رابط الملخص')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
