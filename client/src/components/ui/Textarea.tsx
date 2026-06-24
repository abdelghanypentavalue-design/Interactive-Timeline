import { TextareaHTMLAttributes, forwardRef } from 'react';
import styles from './Input.module.css';

interface Props extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

const Textarea = forwardRef<HTMLTextAreaElement, Props>(
  ({ label, error, className = '', ...props }, ref) => (
    <div className={styles.group}>
      {label && <label className={styles.label}>{label}</label>}
      <textarea
        ref={ref}
        className={`${styles.input} ${error ? styles.error : ''} ${className}`}
        rows={4}
        {...props}
      />
      {error && <span className={styles.errorText}>{error}</span>}
    </div>
  )
);

Textarea.displayName = 'Textarea';
export default Textarea;
