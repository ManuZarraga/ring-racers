import type { ReactNode } from 'react';
import styles from './SectionPage.module.scss';

export function SectionPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <h1 className={styles.title}>{title}</h1>
      {children}
    </>
  );
}
