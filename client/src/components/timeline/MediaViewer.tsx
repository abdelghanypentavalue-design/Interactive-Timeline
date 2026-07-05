import { useState, useRef, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Maximize, MessageSquare, Send, Download } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { useTimelineStore } from '../../stores/timelineStore';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import { api } from '../../lib/api';
import AudioPlayer from './AudioPlayer';
import PdfViewer from './PdfViewer';
import styles from './MediaViewer.module.css';

export default function MediaViewer() {
  const isOpen = useTimelineStore((s) => s.isMediaViewerOpen);
  const items = useTimelineStore((s) => s.mediaViewerItems);
  const index = useTimelineStore((s) => s.mediaViewerIndex);
  const closeMediaViewer = useTimelineStore((s) => s.closeMediaViewer);
  const setMediaViewerIndex = useTimelineStore((s) => s.setMediaViewerIndex);
  const isPreviewMode = useTimelineStore((s) => s.isPreviewMode);
  const previewSlug = useTimelineStore((s) => s.previewSlug);
  const previewToken = useTimelineStore((s) => s.previewToken);
  const mediaFeedbackEventId = useTimelineStore((s) => s.mediaFeedbackEventId);
  const language = useTimelineStore((s) => s.language);
  const [zoom, setZoom] = useState(1);
  const [showComment, setShowComment] = useState(false);
  const [reviewerName, setReviewerName] = useState('');
  const [comment, setComment] = useState('');
  const [commentSent, setCommentSent] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const current = items[index];
  const currentMediaId = current?.mediaId ?? null;

  const commentMutation = useMutation({
    mutationFn: () =>
      api.public.submitFeedback(previewSlug!, previewToken!, {
        reviewer_name: reviewerName,
        comment,
        status: 'comment',
        event_id: mediaFeedbackEventId,
        media_id: currentMediaId,
        media_label: current?.alt || current?.type,
      }),
    onSuccess: () => {
      setCommentSent(true);
      setComment('');
      setShowComment(false);
    },
  });

  useEffect(() => {
    setZoom(1);
    setShowComment(false);
    setCommentSent(false);
    if (videoRef.current) {
      videoRef.current.load();
    }
  }, [index, isOpen]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') closeMediaViewer();
      if (e.key === 'ArrowLeft') setMediaViewerIndex(Math.max(0, index - 1));
      if (e.key === 'ArrowRight') setMediaViewerIndex(Math.min(items.length - 1, index + 1));
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, index, items.length, closeMediaViewer, setMediaViewerIndex]);

  if (!isOpen || !current) return null;

  const t = (en: string, ar: string) => (language === 'ar' ? ar : en);
  const canComment = isPreviewMode && previewSlug && previewToken && mediaFeedbackEventId;
  const canDownload = isPreviewMode && current.clientDownloadable;

  const downloadMedia = () => {
    const url = resolveMediaUrl(current.url);
    const a = document.createElement('a');
    a.href = url;
    a.download = current.downloadName || 'download';
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const toggleFullscreen = () => {
    const el = document.querySelector(`.${styles.viewer}`) as HTMLElement;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      el?.requestFullscreen();
    }
  };

  return (
    <div className={styles.overlay} onClick={closeMediaViewer}>
      <div className={styles.viewer} onClick={(e) => e.stopPropagation()}>
        <div className={styles.toolbar}>
          <span className={styles.counter}>{index + 1} / {items.length}</span>
          <div className={styles.tools}>
            {current.type === 'image' && (
              <>
                <button onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}><ZoomOut size={20} /></button>
                <button onClick={() => setZoom((z) => Math.min(3, z + 0.25))}><ZoomIn size={20} /></button>
              </>
            )}
            <button onClick={toggleFullscreen}><Maximize size={20} /></button>
            {canDownload && (
              <button onClick={downloadMedia} title={t('Download', 'تحميل')}>
                <Download size={20} />
              </button>
            )}
            {canComment && (
              <button
                onClick={() => setShowComment((v) => !v)}
                title={t('Comment on this media', 'علّق على هذا الملف')}
              >
                <MessageSquare size={20} />
              </button>
            )}
            <button onClick={closeMediaViewer}><X size={20} /></button>
          </div>
        </div>

        <div className={styles.content}>
          {items.length > 1 && (
            <button
              className={`${styles.navBtn} ${styles.navPrev}`}
              onClick={() => setMediaViewerIndex(index - 1)}
              disabled={index === 0}
            >
              <ChevronLeft size={28} />
            </button>
          )}

          <div className={styles.mediaContainer}>
            {current.type === 'image' && (
              <img
                src={resolveMediaUrl(current.url)}
                alt={current.alt || ''}
                className={styles.image}
                style={{ transform: `scale(${zoom})` }}
                draggable={false}
              />
            )}
            {current.type === 'video' && (
              <video
                ref={videoRef}
                src={resolveMediaUrl(current.url)}
                controls
                autoPlay
                className={styles.video}
                playsInline
              />
            )}
            {current.type === 'pdf' && <PdfViewer url={current.url} />}
            {current.type === 'audio' && <AudioPlayer url={current.url} />}
          </div>

          {items.length > 1 && (
            <button
              className={`${styles.navBtn} ${styles.navNext}`}
              onClick={() => setMediaViewerIndex(index + 1)}
              disabled={index === items.length - 1}
            >
              <ChevronRight size={28} />
            </button>
          )}
        </div>

        {items.length > 1 && current.type === 'image' && (
          <div className={styles.thumbnails}>
            {items.map((item, i) => (
              <button
                key={i}
                className={`${styles.thumb} ${i === index ? styles.activeThumb : ''}`}
                onClick={() => setMediaViewerIndex(i)}
              >
                <img src={resolveMediaUrl(item.url)} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        )}

        {showComment && canComment && (
          <form
            className={styles.commentForm}
            onSubmit={(e) => {
              e.preventDefault();
              if (reviewerName.trim() && comment.trim()) commentMutation.mutate();
            }}
          >
            <p className={styles.commentTitle}>{t('Pin a comment on this media', 'علّق على هذا الملف')}</p>
            <input
              type="text"
              placeholder={t('Your name', 'اسمك')}
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              className={styles.commentInput}
              required
            />
            <textarea
              placeholder={t('What should change?', 'ما الذي تريد تعديله؟')}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className={styles.commentTextarea}
              rows={3}
              required
            />
            <button type="submit" className={styles.commentSubmit} disabled={commentMutation.isPending}>
              <Send size={16} />
              {t('Send feedback', 'إرسال')}
            </button>
          </form>
        )}

        {commentSent && (
          <p className={styles.commentSent}>{t('Feedback sent — thank you!', 'تم إرسال ملاحظتك — شكراً!')}</p>
        )}
      </div>
    </div>
  );
}
