import type { Theme, Language } from '../../types';
import styles from './WelcomeBanner.module.css';

interface Props {
  name: string;
  theme: Theme;
  language: Language;
}

export default function WelcomeBanner({ name, theme, language }: Props) {
  const t =
    language === 'ar'
      ? <>أهلاً، <strong>{name}</strong> — استكشف رحلتنا</>
      : <>Welcome, <strong>{name}</strong> — explore our story</>;

  return (
    <div
      className={styles.banner}
      style={{
        background: `${theme.accent_color}18`,
        borderColor: `${theme.accent_color}33`,
        color: theme.text_color,
      }}
    >
      {t}
    </div>
  );
}
