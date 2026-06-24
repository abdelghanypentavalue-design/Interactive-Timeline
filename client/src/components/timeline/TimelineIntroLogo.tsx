import { useEffect } from 'react';
import { motion } from 'framer-motion';
import type { ProjectFull, Theme } from '../../types';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import styles from './TimelineIntroLogo.module.css';

interface Props {
  project: ProjectFull;
  theme: Theme;
  onComplete: () => void;
}

export default function TimelineIntroLogo({ project, theme, onComplete }: Props) {
  const logo = project.company_logo_url ? resolveMediaUrl(project.company_logo_url) : null;

  useEffect(() => {
    if (!logo) {
      onComplete();
      return;
    }
    const timer = window.setTimeout(onComplete, 2500);
    return () => window.clearTimeout(timer);
  }, [onComplete, logo]);

  if (!logo) return null;

  return (
    <motion.div
      className={styles.overlay}
      style={{ background: theme.background_color }}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
    >
      <motion.img
        src={logo}
        alt={project.company_name}
        className={styles.logo}
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
      />
      {project.company_name && (
        <motion.span
          className={styles.name}
          style={{ color: theme.accent_color }}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.5 }}
        >
          {project.company_name}
        </motion.span>
      )}
    </motion.div>
  );
}
