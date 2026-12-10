import { useId, useRef, useState } from 'react';
import { ChevronDown, Flag, Star } from 'lucide-react';
import type { CatalogTrack, GameCup } from '@ring-racers/shared';
import { GameCupHeader } from '../../components/GameCupHeader';
import { Section } from '../../components/Section';
import styles from './CupCalendar.module.scss';

function raceCount(cup: GameCup) {
  return `${cup.trackIds.length} ${cup.trackIds.length === 1 ? 'carrera' : 'carreras'}`;
}

export function CupCalendar({
  rounds,
  options,
  tracks,
  participants,
  onChange,
}: {
  rounds: (GameCup | undefined)[];
  options: GameCup[];
  tracks: CatalogTrack[];
  participants: string;
  onChange: (round: number, gameCupId: string) => void;
}) {
  const [selection, setSelection] = useState(0);
  const [search, setSearch] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const trackById = new Map(tracks.map((track) => [track.id, track]));
  const complete = rounds.every((cup) => cup?.trackIds.length);
  const total = rounds.reduce((sum, cup) => sum + (cup?.trackIds.length ?? 0), 0);
  const matching = options.filter(({ name }) =>
    name.toLocaleLowerCase('es').includes(search.trim().toLocaleLowerCase('es')),
  );
  return (
    <Section title="Calendario" icon={<Flag size={17} />}>
      <div className={styles.cards}>
        {rounds.map((cup, index) => (
          <button
            type="button"
            key={index}
            className={styles.card}
            aria-haspopup="dialog"
            aria-label={`Cambiar Cup de la ronda ${index + 1}: ${cup?.name ?? 'sin configurar'}`}
            onClick={() => {
              setSelection(index);
              setSearch('');
              dialog.current?.showModal();
            }}
          >
            <strong>Ronda {index + 1}</strong>
            {cup ? (
              <GameCupHeader gameCup={cup} />
            ) : (
              <span className={styles.missing}>Elegir Cup</span>
            )}
            <span className={styles.count}>
              {cup?.trackIds.length ? raceCount(cup) : 'Calendario sin datos'}{' '}
              <ChevronDown size={14} aria-hidden="true" />
            </span>
          </button>
        ))}
      </div>
      <div className={styles.summary} aria-live="polite">
        <strong>
          {rounds.length} rondas · {total} carreras
        </strong>
        <span>{participants}</span>
        <span data-ready={complete}>
          {complete ? 'Calendario listo' : 'El catálogo de una o más rondas está incompleto'}
        </span>
      </div>
      {total > 0 && (
        <details className={styles.details}>
          <summary>Consultar circuitos en orden</summary>
          <div className={styles.trackGrid}>
            {rounds.map(
              (cup, index) =>
                cup && (
                  <div key={index}>
                    <h3>
                      Ronda {index + 1} · {cup.name}
                    </h3>
                    <ol>
                      {cup.trackIds.map((trackId) => {
                        const track = trackById.get(trackId);
                        return (
                          <li key={trackId}>
                            {track?.name ?? trackId}
                            {track?.isEmblematic && (
                              <Star role="img" aria-label="Circuito emblemático" size={12} />
                            )}
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                ),
            )}
          </div>
        </details>
      )}
      <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId}>
        <div className={styles.dialogHeading}>
          <h2 id={titleId}>Elegir Cup · Ronda {selection + 1}</h2>
          <button type="button" onClick={() => dialog.current?.close()}>
            Cerrar
          </button>
        </div>
        <label className={styles.search}>
          Buscar Cup
          <input value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <div className={styles.options}>
          {matching.map((cup) => (
            <button
              className={styles.option}
              type="button"
              key={cup.id}
              aria-label={`${cup.name} · ${raceCount(cup)}`}
              aria-pressed={rounds[selection]?.id === cup.id}
              onClick={() => {
                onChange(selection, cup.id);
                dialog.current?.close();
              }}
            >
              <GameCupHeader gameCup={cup} />
              <strong>{cup.name}</strong>
              <span>{raceCount(cup)}</span>
            </button>
          ))}
          {!matching.length && <p>No hay Cups disponibles para esta búsqueda.</p>}
        </div>
      </dialog>
    </Section>
  );
}
