import { Outlet, NavLink } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { LogOut, LayoutDashboard } from 'lucide-react';
import styles from './AdminLayout.module.css';

export default function AdminLayout() {
  const { admin, logout } = useAuthStore();

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <div className={styles.logo}>
            <span className={styles.logoIcon}>SS</span>
          </div>
          <div>
            <h1>Shutter Studio</h1>
            <p>Timeline Platform</p>
          </div>
        </div>

        <nav className={styles.nav}>
          <NavLink to="/admin" end className={({ isActive }) => `${styles.navLink} ${isActive ? styles.active : ''}`}>
            <LayoutDashboard size={20} />
            <span>Projects</span>
          </NavLink>
        </nav>

        <div className={styles.footer}>
          <div className={styles.user}>
            <div className={styles.avatar}>{admin?.email?.[0]?.toUpperCase()}</div>
            <span className={styles.email}>{admin?.email}</span>
          </div>
          <button className={styles.logout} onClick={() => logout()}>
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
