import { SelectHTMLAttributes, forwardRef } from 'react';
import styles from './Input.module.css';

interface Option {
  value: string;
  label: string;
}

interface Props extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: Option[];
}

const Select = forwardRef<HTMLSelectElement, Props>(
  ({ label, options, className = '', ...props }, ref) => (
    <div className={styles.group}>
      {label && <label className={styles.label}>{label}</label>}
      <select ref={ref} className={`${styles.input} ${className}`} {...props}>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  )
);

Select.displayName = 'Select';
export default Select;
