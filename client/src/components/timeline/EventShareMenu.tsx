import { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Share2, Check, QrCode, Link2 } from 'lucide-react';
import type { Theme, Language } from '../../types';
import { copyToClipboard } from '../../lib/copyToClipboard';
import { trackTimelineEvent } from '../../lib/analytics';
import styles from './EventShareMenu.module.css';

interface Props {
  eventId: string;
  eventTitle: string;
  theme: Theme;
  language: Language;
  slug?: string;
}

export default function EventShareMenu({ eventId, eventTitle, theme, language, slug }: Props) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [popoverStyle, setPopoverStyle] = useState<React.CSSProperties>({});
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const resolvedSlug = slug || window.location.pathname.match(/\/timeline\/([^/]+)/)?.[1];
  const shareUrl = resolvedSlug
    ? `${window.location.origin}/timeline/${resolvedSlug}?view=events&event=${eventId}`
    : '';

  const qrUrl = shareUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(shareUrl)}`
    : '';

  const positionPopover = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const popoverW = 220;
    const popoverH = 280;
    const gap = 8;
    const pad = 12;

    let top = rect.bottom + gap;
    let left = rect.left + rect.width / 2 - popoverW / 2;

    if (top + popoverH > window.innerHeight - pad) {
      top = rect.top - popoverH - gap;
    }
    if (top < pad) top = pad;

    left = Math.max(pad, Math.min(left, window.innerWidth - popoverW - pad));

    setPopoverStyle({
      position: 'fixed',
      top,
      left,
      width: popoverW,
      zIndex: 400,
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    positionPopover();
    const onScroll = () => positionPopover();
    const close = (e: MouseEvent) => {
      const t = e.target as Node;
      if (
        triggerRef.current?.contains(t) ||
        popoverRef.current?.contains(t)
      ) {
        return;
      }
      setOpen(false);
    };
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', positionPopover);
    document.addEventListener('mousedown', close);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', positionPopover);
      document.removeEventListener('mousedown', close);
    };
  }, [open, positionPopover]);

  const copyLink = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!shareUrl) return;
    const ok = await copyToClipboard(shareUrl);
    if (ok) {
      if (resolvedSlug) {
        trackTimelineEvent(resolvedSlug, 'share_click', { event_id: eventId });
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const toggleOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!shareUrl) return;
    setOpen((v) => !v);
  };

  const t = (en: string, ar: string) => (language === 'ar' ? ar : en);

  const popover =
    open && shareUrl
      ? createPortal(
          <div
            ref={popoverRef}
            className={styles.popover}
            style={{
              ...popoverStyle,
              borderColor: `${theme.accent_color}44`,
              color: theme.text_color || '#fff',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <img src={qrUrl} alt="" width={180} height={180} className={styles.qr} />
            <p className={styles.hint}>{eventTitle}</p>
            <div className={styles.row}>
              <button
                type="button"
                className={styles.action}
                style={{ borderColor: `${theme.accent_color}44`, color: theme.accent_color }}
                onClick={copyLink}
              >
                {copied ? <Check size={14} /> : <Link2 size={14} />}
                {copied ? t('Copied', 'تم') : t('Copy link', 'نسخ')}
              </button>
              <a
                href={qrUrl}
                target="_blank"
                rel="noreferrer"
                className={styles.action}
                style={{ borderColor: `${theme.accent_color}44`, color: theme.accent_color }}
                onClick={(e) => e.stopPropagation()}
              >
                <QrCode size={14} />
                {t('QR', 'رمز')}
              </a>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        style={{ borderColor: `${theme.accent_color}44`, color: theme.accent_color }}
        onClick={toggleOpen}
        title={t('Share this event', 'مشاركة هذا الحدث')}
      >
        <Share2 size={16} />
        <span>{copied && !open ? t('Copied', 'تم') : t('Share', 'مشاركة')}</span>
      </button>
      {popover}
    </>
  );
}
