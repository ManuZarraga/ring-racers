import { useQuery } from '@tanstack/react-query';
import { Route } from 'lucide-react';
import { EmptyState } from '../../components/EmptyState';
import { emblematicTracksQuery } from '../../services/championship';
import styles from './EmblematicTracks.module.scss';

export function EmblematicTracks() {
  const tracks = useQuery(emblematicTracksQuery);

  if (tracks.isPending) return <EmptyState title="Cargando circuitos…" />;
  if (tracks.isError) return <EmptyState title="No se pudieron consultar los circuitos" />;
  if (!tracks.data.length)
    return <EmptyState title="Todavía no hay circuitos emblemáticos registrados" />;

  return (
    <ul className={styles.list}>
      {tracks.data.map((track) => (
        <li key={track.id} className={styles.track}>
          {track.imagePath ? (
            <img src={track.imagePath} alt="" width="320" height="200" loading="lazy" />
          ) : (
            <span className={styles.fallback}>
              <Route size={32} aria-hidden="true" />
            </span>
          )}
          <span className={styles.name}>{track.name}</span>
        </li>
      ))}
    </ul>
  );
}
