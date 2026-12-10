import { useState } from 'react';
import { Shield, Trophy, UserRound } from 'lucide-react';
import styles from './AssetMark.module.scss';

const icons = { team: Shield, driver: UserRound, trophy: Trophy };

type AssetMarkProps = {
  kind: keyof typeof icons;
  label: string;
  src?: string | null;
};

export function AssetMark({ kind, label, src }: AssetMarkProps) {
  const [failedSource, setFailedSource] = useState<string>();
  const Icon = icons[kind];

  return (
    <span className={styles.mark} role="img" aria-label={label}>
      {src && src !== failedSource ? (
        <img src={src} alt="" onError={() => setFailedSource(src)} />
      ) : (
        <Icon size={22} strokeWidth={1.65} aria-hidden="true" />
      )}
    </span>
  );
}
