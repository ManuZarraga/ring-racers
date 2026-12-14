import { useState } from 'react';
import type { CompetitionView } from '@ring-racers/shared';
import { Section } from '../../components/Section';
import form from '../competition/Competition.module.scss';
import { CircuitForm } from './CircuitForm';
import { CircuitImage } from './CircuitCards';
import { WinnersManager } from './WinnersManager';
import styles from './EmblematicAdmin.module.scss';

export function EmblematicAdmin({ view }: { view: CompetitionView }) {
  const [mode, setMode] = useState<{ kind: 'new' } | { kind: 'edit' | 'winners'; id: string }>();
  const tracks = view.emblematicTracks ?? [];
  const selected = mode && 'id' in mode ? tracks.find(({ id }) => id === mode.id) : undefined;
  const close = () => setMode(undefined);
  return (
    <Section
      title="Circuitos emblemáticos"
      action={
        <button
          className={form.button}
          data-primary="true"
          disabled={!view.emblematicAdminEnabled}
          onClick={() => setMode({ kind: 'new' })}
        >
          Agregar circuito emblemático
        </button>
      }
    >
      <div className={form.stack}>
        {!view.emblematicAdminEnabled && (
          <p className={form.muted}>
            La administración estará disponible al aplicar la migración de circuitos.
          </p>
        )}
        {mode?.kind === 'new' && <CircuitForm key="new" view={view} close={close} />}
        {mode?.kind === 'edit' && selected && (
          <CircuitForm key={selected.id} view={view} setting={selected} close={close} />
        )}
        {mode?.kind === 'winners' && selected && (
          <WinnersManager key={selected.id} view={view} track={selected} close={close} />
        )}
        <ul className={styles.catalog}>
          {tracks.map((track) => {
            const count = view.awards.filter(({ trackId }) => trackId === track.id).length;
            return (
              <li key={track.id}>
                <CircuitImage src={track.imagePath} />
                <div>
                  <strong>{track.name}</strong>
                  <p className={form.muted}>
                    {track.active ? 'Activo' : 'Retirado'} ·{' '}
                    {count === 1 ? '1 galardón' : `${count} galardones`}
                  </p>
                </div>
                <div className={form.actions}>
                  <button
                    className={form.button}
                    type="button"
                    disabled={!view.emblematicAdminEnabled}
                    onClick={() => setMode({ kind: 'edit', id: track.id })}
                  >
                    Editar
                  </button>
                  <button
                    className={form.button}
                    type="button"
                    disabled={!view.emblematicAdminEnabled}
                    onClick={() => setMode({ kind: 'winners', id: track.id })}
                  >
                    Gestionar ganadores
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </Section>
  );
}
