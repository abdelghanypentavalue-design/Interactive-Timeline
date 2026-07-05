import type { Language } from '../../types';
import type { ClientApprovalStatus } from '../../types';
import styles from './PreviewApprovalBadge.module.css';

interface Props {
  status: ClientApprovalStatus;
  language: Language;
}

const LABELS: Record<ClientApprovalStatus, { en: string; ar: string }> = {
  awaiting: { en: 'Awaiting your feedback', ar: 'بانتظار ملاحظاتك' },
  changes_requested: { en: 'Changes requested', ar: 'مطلوب تعديلات' },
  approved: { en: 'Approved for publish', ar: 'معتمد للنشر' },
};

export default function PreviewApprovalBadge({ status, language }: Props) {
  const label = LABELS[status];
  return (
    <div className={`${styles.badge} ${styles[status]}`} aria-live="polite">
      {language === 'ar' ? label.ar : label.en}
    </div>
  );
}
