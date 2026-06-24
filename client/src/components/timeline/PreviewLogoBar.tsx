import { motion } from 'framer-motion';
import type { ProjectFull, Theme } from '../../types';
import { getLocalizedField } from '../../types';
import { useTimelineStore } from '../../stores/timelineStore';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import styles from './PreviewLogoBar.module.css';
interface Props {
  project: ProjectFull;
  theme: Theme;
}

/** Always-visible company logo on the public preview page */
export default function PreviewLogoBar({ project, theme }: Props) {
  const language = useTimelineStore((s) => s.language);
  const logo = project.company_logo_url ? resolveMediaUrl(project.company_logo_url) : null;
  const title = getLocalizedField(project, 'title', language);
  if (!logo && !project.company_name && !title) return null;

  return (
    <motion.div
      className={styles.bar}
      style={{ borderColor: `${theme.accent_color}33`, background: `${theme.background_color}ee` }}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
    >
      {logo && <img src={logo} alt={project.company_name} className={styles.logo} />}
      {title && (
        <span className={styles.projectTitle} style={{ color: theme.text_color }}>
          {title}
        </span>
      )}
      {project.company_name && (
        <span className={styles.name} style={{ color: theme.accent_color }}>
          {project.company_name}
        </span>
      )}
    </motion.div>
  );
}
