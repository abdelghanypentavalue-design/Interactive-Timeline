import { useState, useEffect } from 'react';
import { Lock } from 'lucide-react';
import type { ProjectFull, Theme } from '../../types';
import styles from './AccessGate.module.css';

interface Props {
  project: ProjectFull;
  theme: Theme;
  children: React.ReactNode;
}

function storageKey(slug: string) {
  return `timeline-access-${slug}`;
}

export default function AccessGate({ project, theme, children }: Props) {
  const settings = project.settings;
  const enabled = settings?.access_password_enabled && settings?.access_password;
  const [unlocked, setUnlocked] = useState(() => {
    if (!enabled) return true;
    return sessionStorage.getItem(storageKey(project.slug)) === settings?.access_password;
  });
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('access');
    if (enabled && param && param === settings?.access_password) {
      sessionStorage.setItem(storageKey(project.slug), param);
      setUnlocked(true);
    }
  }, [enabled, project.slug, settings?.access_password]);

  if (!enabled || unlocked) return <>{children}</>;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input === settings?.access_password) {
      sessionStorage.setItem(storageKey(project.slug), input);
      setUnlocked(true);
      setError(false);
    } else {
      setError(true);
    }
  };

  return (
    <div className={styles.gate} style={{ background: theme.background_color, color: theme.text_color }}>
      <div className={styles.card} style={{ borderColor: `${theme.accent_color}44` }}>
        <Lock size={32} style={{ color: theme.accent_color }} />
        <h1>VIP Access</h1>
        <p>Enter the access code to view this timeline.</p>
        <form onSubmit={submit}>
          <input
            type="password"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Access code"
            className={styles.input}
            autoFocus
          />
          {error && <p className={styles.error}>Incorrect code</p>}
          <button type="submit" className={styles.btn} style={{ background: theme.primary_color }}>
            Enter
          </button>
        </form>
      </div>
    </div>
  );
}
