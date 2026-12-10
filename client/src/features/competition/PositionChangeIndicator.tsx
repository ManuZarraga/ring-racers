import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import type { Ranked } from '@ring-racers/shared';
import styles from './StandingsTables.module.scss';

export function PositionChangeIndicator({ row, previous }: { row: Ranked; previous?: Ranked }) {
  const delta = previous ? previous.position - row.position : 0;
  const Icon = delta > 0 ? ArrowUp : delta < 0 ? ArrowDown : Minus;
  const label = !previous
    ? 'Sin referencia anterior'
    : delta === 0
      ? 'Sin cambios'
      : `${delta > 0 ? 'Ganó' : 'Perdió'} ${Math.abs(delta)} ${Math.abs(delta) === 1 ? 'posición' : 'posiciones'}`;
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={styles.change}
      data-trend={Math.sign(delta)}
    >
      <Icon size={12} aria-hidden="true" />
      {delta !== 0 && <span aria-hidden="true">{Math.abs(delta)}</span>}
    </span>
  );
}
