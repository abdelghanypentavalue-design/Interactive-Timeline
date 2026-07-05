import type { ProjectFull } from '../../types';
import { getPublishChecklist } from '../../lib/publishChecklist';
import styles from './PublishChecklist.module.css';

interface Props {
  project: ProjectFull;
}

export default function PublishChecklist({ project }: Props) {
  const { items, score, canPublish } = getPublishChecklist(project);

  return (
    <div>
      <div className={styles.header}>
        <div>
          <h3 className={styles.scoreLabel}>Readiness score</h3>
          <div className={styles.score}>{score}%</div>
        </div>
      </div>
      <ul className={styles.list}>
        {items.map((item, i) => (
          <li key={i} className={styles.item}>
            <span className={`${styles.dot} ${styles[`dot_${item.level}`]}`} />
            <span>{item.message}</span>
          </li>
        ))}
      </ul>
      {!canPublish && project.status === 'draft' && (
        <p className={styles.blocked}>Fix errors above before publishing.</p>
      )}
    </div>
  );
}
