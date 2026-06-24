import { CheckCircle, AlertCircle, X } from 'lucide-react';
import styles from './AdminToast.module.css';

export interface ToastMessage {
  id: number;
  text: string;
  type: 'success' | 'error';
}

interface Props {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export default function AdminToast({ toast, onDismiss }: Props) {
  if (!toast) return null;

  return (
    <div className={`${styles.toast} ${styles[toast.type]}`} role="status" aria-live="polite">
      {toast.type === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
      <span className={styles.text}>{toast.text}</span>
      <button type="button" className={styles.close} onClick={onDismiss} aria-label="Dismiss">
        <X size={16} />
      </button>
    </div>
  );
}
