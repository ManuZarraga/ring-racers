import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Flag, Menu, X } from 'lucide-react';
import { matchPath, NavLink, Outlet, useLocation } from 'react-router';
import { healthQuery } from '../services/championship';
import { navigation } from './navigation';
import styles from './AppLayout.module.scss';

export function AppLayout() {
  const { pathname } = useLocation();
  const title =
    navigation.find(({ path }) => matchPath({ path, end: path === '/' }, pathname))?.title ??
    'Página no encontrada';
  const [menuOpen, setMenuOpen] = useState(false);
  const health = useQuery(healthQuery);
  const connection = health.isError
    ? 'Sin conexión'
    : health.isSuccess
      ? 'API conectada'
      : 'Conectando';

  return (
    <div className={styles.layout}>
      <a href="#main-content" className={styles.skip}>
        Saltar al contenido
      </a>
      <aside className={styles.sidebar}>
        <NavLink to="/" className={styles.brand} onClick={() => setMenuOpen(false)}>
          <span className={styles.brandIcon}>
            <Flag size={22} aria-hidden="true" />
          </span>
          <span className={styles.brandWords}>
            <strong>RING RACERS</strong>
            <span>CHAMPIONSHIP</span>
          </span>
        </NavLink>
        <button
          type="button"
          className={styles.menuButton}
          aria-expanded={menuOpen}
          aria-controls="main-navigation"
          aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
        <nav
          id="main-navigation"
          aria-label="Navegación principal"
          className={styles.navigation}
          data-open={menuOpen}
        >
          {navigation.map(({ path, title, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/'}
              className={styles.navItem}
              onClick={() => setMenuOpen(false)}
            >
              <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
              {title}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className={styles.workspace}>
        <header className={styles.topbar}>
          <span>{title}</span>
          <span className={styles.connection} role="status" data-state={health.status}>
            <span aria-hidden="true" />
            {connection}
          </span>
        </header>
        <main id="main-content" tabIndex={-1} className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
