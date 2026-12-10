import { useState } from 'react';
import { UserRound } from 'lucide-react';
import type { Driver } from '@ring-racers/shared';
import styles from './DriverImage.module.scss';

const sourcesByVariant = {
  portrait: ['portraitPath', 'rankingIconPath', 'minimapIconPath', 'iconPath'],
  ranking: ['rankingIconPath', 'portraitPath', 'minimapIconPath', 'iconPath'],
  minimap: ['minimapIconPath', 'rankingIconPath', 'portraitPath', 'iconPath'],
} as const;

type ImagePathField = (typeof sourcesByVariant)[keyof typeof sourcesByVariant][number];

type DriverImageProps = {
  driver: Pick<Driver, 'name'> & Partial<Pick<Driver, ImagePathField>>;
  variant: keyof typeof sourcesByVariant;
  alt?: string;
};

export function DriverImage({ driver, variant, alt = driver.name }: DriverImageProps) {
  const [failedSources, setFailedSources] = useState<string[]>([]);
  const source = sourcesByVariant[variant]
    .map((field) => driver[field])
    .find((path) => path && !failedSources.includes(path));

  return (
    <span className={styles.image} data-variant={variant}>
      {source ? (
        <img
          key={source}
          src={source}
          alt={alt}
          loading={variant === 'portrait' ? 'lazy' : undefined}
          onError={() => setFailedSources((failed) => [...failed, source])}
        />
      ) : (
        <span
          className={styles.fallback}
          role={alt ? 'img' : undefined}
          aria-label={alt || undefined}
          aria-hidden={!alt}
        >
          <UserRound aria-hidden="true" />
        </span>
      )}
    </span>
  );
}
