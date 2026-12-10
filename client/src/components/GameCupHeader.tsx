import { useState } from 'react';
import type { GameCup } from '@ring-racers/shared';
import styles from './GameCupHeader.module.scss';

export function GameCupHeader({
  gameCup,
  variant = 'card',
}: {
  gameCup: Pick<GameCup, 'name' | 'headerPath'>;
  variant?: 'card' | 'compact';
}) {
  const [failedSrc, setFailedSrc] = useState<string>();
  const src = gameCup.headerPath;
  return (
    <span className={styles.header} data-variant={variant}>
      {src && src !== failedSrc ? (
        <img src={src} alt={gameCup.name} onError={() => setFailedSrc(src)} />
      ) : (
        <span>{gameCup.name}</span>
      )}
    </span>
  );
}
