import { useId } from 'react';
import type { ReactNode } from 'react';
import styles from './Section.module.scss';

type SectionProps = {
  title: string;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
};

export function Section({ title, icon, action, children }: SectionProps) {
  const label = useId();

  return (
    <section className={styles.section} aria-labelledby={label}>
      <header className={styles.heading}>
        {icon && (
          <span className={styles.icon} aria-hidden="true">
            {icon}
          </span>
        )}
        <h2 id={label}>{title}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}
