import { useId, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { CupView } from '@ring-racers/shared';
import { useNavigate } from 'react-router';
import { useCompetitionCommand } from './api';
import { statusText } from './labels';
import styles from './Competition.module.scss';
import danger from './DeleteCupDialog.module.scss';

export function DeleteCupDialog({ cup }: { cup: CupView }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [name, setName] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const navigate = useNavigate();
  const command = useCompetitionCommand(() => navigate('/administracion', { replace: true }));
  const races = cup.rounds.flatMap((round) => round.races);
  const results = races.reduce((sum, race) => sum + race.results.length, 0);
  const finished = cup.status === 'FINISHED';
  const canDelete = name === cup.name && (!finished || confirmed) && !command.isPending;

  return (
    <section className={danger.actions} aria-label="Acciones destructivas">
      <h2>Acciones destructivas</h2>
      <button
        type="button"
        className={danger.button}
        onClick={() => {
          setName('');
          setConfirmed(false);
          command.reset();
          dialog.current?.showModal();
        }}
      >
        <Trash2 size={16} aria-hidden="true" /> Eliminar Copa
      </button>
      <dialog
        ref={dialog}
        className={danger.dialog}
        aria-labelledby={titleId}
        onCancel={(event) => {
          if (command.isPending) event.preventDefault();
        }}
      >
        <form
          className={styles.stack}
          onSubmit={(event) => {
            event.preventDefault();
            if (!canDelete) return;
            command.mutate({
              path: `/cups/${cup.id}`,
              method: 'DELETE',
              body: { name, confirmFinished: confirmed },
            });
          }}
        >
          <h2 id={titleId}>Eliminar {cup.name}</h2>
          <p>
            {statusText[cup.status]} · {races.length} carreras · {results} llegadas individuales
          </p>
          <p className={styles.muted}>
            Se perderán los datos de esta edición y sus clasificaciones derivadas. Se guardará un
            respaldo de SQLite antes de eliminarla.
          </p>
          <label className={styles.field}>
            Escribí el nombre exacto de la Copa
            <input
              value={name}
              autoComplete="off"
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          {finished && (
            <label className={styles.compact}>
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(event) => setConfirmed(event.target.checked)}
              />
              Confirmo que quiero eliminar una Copa finalizada y sus datos de Historia y Palmarés.
            </label>
          )}
          {command.error && (
            <p className={styles.notice} role="alert">
              {command.error.message}
            </p>
          )}
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.button}
              disabled={command.isPending}
              onClick={() => dialog.current?.close()}
            >
              Cancelar
            </button>
            <button type="submit" className={danger.button} disabled={!canDelete}>
              <Trash2 size={16} aria-hidden="true" />{' '}
              {command.isPending ? 'Eliminando…' : 'Eliminar definitivamente'}
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}
