import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import type { ReactNode } from 'react';
import styles from './ActionLink.module.scss';

export function ActionLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link className={styles.link} to={to}>
      {children}
      <ArrowRight size={16} aria-hidden="true" />
    </Link>
  );
}
