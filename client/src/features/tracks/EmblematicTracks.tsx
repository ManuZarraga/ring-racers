import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Route } from 'lucide-react';
import { useRef } from 'react';
import { Link } from 'react-router';
import { EmptyState } from '../../components/EmptyState';
import { emblematicTracksQuery } from '../../services/championship';
import styles from './EmblematicTracks.module.scss';

export function EmblematicTracks() {
  const tracks = useQuery(emblematicTracksQuery);
  const list = useRef<HTMLUListElement>(null);

  if (tracks.isPending) return <EmptyState title="Cargando circuitos…" />;
  if (tracks.isError) return <EmptyState title="No se pudieron consultar los circuitos" />;
  if (!tracks.data.length)
    return <EmptyState title="Todavía no hay circuitos emblemáticos registrados" />;

  function move(direction: number) {
    const rail = list.current;
    const first = rail?.firstElementChild;
    if (!rail || !first) return;
    const stride = first.getBoundingClientRect().width + 1;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    rail.scrollBy({ left: direction * stride, behavior: reduceMotion ? 'instant' : 'smooth' });
  }

  return (
    <div className={styles.carousel}>
      <ul
        className={styles.list}
        ref={list}
        tabIndex={0}
        aria-label="Circuitos emblemáticos activos"
      >
        {tracks.data.map((track) => (
          <li key={track.id} className={styles.track}>
            {track.imagePath ? (
              <img src={track.imagePath} alt="" width="320" height="200" loading="lazy" />
            ) : (
              <span className={styles.fallback}>
                <Route size={32} aria-hidden="true" />
              </span>
            )}
            <Link to={`/circuitos#circuito-${track.id}`} className={styles.name}>
              {track.name}
            </Link>
          </li>
        ))}
      </ul>
      <div className={styles.controls}>
        <button type="button" onClick={() => move(-1)} aria-label="Circuito anterior">
          <ChevronLeft size={18} />
        </button>
        <button type="button" onClick={() => move(1)} aria-label="Circuito siguiente">
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}
