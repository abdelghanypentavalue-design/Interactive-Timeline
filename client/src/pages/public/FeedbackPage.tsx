import { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Check, MessageSquare, Send } from 'lucide-react';
import { api } from '../../lib/api';
import { useTimelineStore } from '../../stores/timelineStore';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import type { FeedbackStatus, Language } from '../../types';
import styles from './FeedbackPage.module.css';

export default function FeedbackPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const previewToken = searchParams.get('token');
  const setLanguage = useTimelineStore((s) => s.setLanguage);
  const language = useTimelineStore((s) => s.language);

  const [reviewerName, setReviewerName] = useState('');
  const [comment, setComment] = useState('');
  const [status, setStatus] = useState<FeedbackStatus>('comment');
  const [eventId, setEventId] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const { data: project, isLoading, error } = useQuery({
    queryKey: ['feedback-form', slug, previewToken],
    queryFn: () => api.public.previewTimeline(slug!, previewToken!),
    enabled: !!slug && !!previewToken,
  });

  const mutation = useMutation({
    mutationFn: () =>
      api.public.submitFeedback(slug!, previewToken!, {
        reviewer_name: reviewerName,
        comment,
        status,
        event_id: eventId || null,
      }),
    onSuccess: () => {
      setSubmitted(true);
      setComment('');
    },
  });

  useEffect(() => {
    if (project?.settings?.default_language) {
      setLanguage(project.settings.default_language);
    }
  }, [project, setLanguage]);

  if (!previewToken) {
    return (
      <div className={styles.center}>
        <h1>Invalid feedback link</h1>
        <p>This link is missing a security token. Ask your project manager for the feedback QR code.</p>
      </div>
    );
  }

  if (isLoading) return <LoadingSpinner fullScreen />;
  if (error || !project) {
    return (
      <div className={styles.center}>
        <h1>Link not found</h1>
        <p>This feedback link may be invalid or expired.</p>
      </div>
    );
  }

  const lang: Language = language;
  const t = (en: string, ar: string) => (lang === 'ar' ? ar : en);
  const title = lang === 'ar' ? project.title_ar || project.title_en : project.title_en;

  return (
    <div className={styles.page} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div className={styles.card}>
        <div className={styles.iconWrap}>
          <MessageSquare size={28} />
        </div>
        <h1>{t('Share your feedback', 'شاركنا ملاحظاتك')}</h1>
        <p className={styles.subtitle}>
          {title} · {project.company_name}
        </p>
        <p className={styles.hint}>
          {t(
            'Scan was successful — tell us what you think about this timeline before it goes live.',
            'تم المسح بنجاح — أخبرنا برأيك في هذا الجدول الزمني قبل نشره.'
          )}
        </p>

        {submitted ? (
          <div className={styles.successBox}>
            <Check size={32} />
            <h2>{t('Thank you!', 'شكراً لك!')}</h2>
            <p>{t('Your feedback was sent to the team.', 'تم إرسال ملاحظاتك إلى الفريق.')}</p>
            <button type="button" className={styles.secondaryBtn} onClick={() => setSubmitted(false)}>
              {t('Send another note', 'إرسال ملاحظة أخرى')}
            </button>
          </div>
        ) : (
          <form
            className={styles.form}
            onSubmit={(e) => {
              e.preventDefault();
              if (!reviewerName.trim() || !comment.trim()) return;
              mutation.mutate();
            }}
          >
            <label>
              {t('Your name', 'اسمك')}
              <input
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                required
                maxLength={120}
                placeholder={t('Client name', 'اسم العميل')}
              />
            </label>

            <label>
              {t('Related event (optional)', 'الحدث (اختياري)')}
              <select value={eventId} onChange={(e) => setEventId(e.target.value)}>
                <option value="">{t('Whole timeline', 'الجدول الزمني كاملاً')}</option>
                {(project.events || []).map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {lang === 'ar' ? ev.title_ar || ev.title_en : ev.title_en}
                  </option>
                ))}
              </select>
            </label>

            <fieldset className={styles.statusField}>
              <legend>{t('Feedback type', 'نوع الملاحظة')}</legend>
              <label>
                <input
                  type="radio"
                  name="status"
                  checked={status === 'approved'}
                  onChange={() => setStatus('approved')}
                />
                {t('Approve', 'موافقة')}
              </label>
              <label>
                <input
                  type="radio"
                  name="status"
                  checked={status === 'needs_changes'}
                  onChange={() => setStatus('needs_changes')}
                />
                {t('Request changes', 'طلب تعديلات')}
              </label>
              <label>
                <input
                  type="radio"
                  name="status"
                  checked={status === 'comment'}
                  onChange={() => setStatus('comment')}
                />
                {t('Comment only', 'تعليق فقط')}
              </label>
            </fieldset>

            <label>
              {t('Your message', 'رسالتك')}
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                required
                rows={5}
                maxLength={2000}
                placeholder={t('What should we change or improve?', 'ما الذي يجب تغييره أو تحسينه؟')}
              />
            </label>

            {mutation.isError && (
              <p className={styles.error}>
                {mutation.error instanceof Error ? mutation.error.message : t('Failed to send', 'فشل الإرسال')}
              </p>
            )}

            <button type="submit" className={styles.submitBtn} disabled={mutation.isPending}>
              <Send size={18} />
              {mutation.isPending ? t('Sending…', 'جارٍ الإرسال…') : t('Send feedback', 'إرسال الملاحظات')}
            </button>
          </form>
        )}

        <footer className={styles.footer}>
          <span>Powered by</span> <strong>Shutter Studio</strong>
        </footer>
      </div>
    </div>
  );
}
