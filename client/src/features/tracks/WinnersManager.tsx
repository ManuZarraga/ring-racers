import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type {
  AwardManagement,
  AwardOrigin,
  CircuitSetting,
  CompetitionView,
  ManagedAward,
} from '@ring-racers/shared';
import { Link } from 'react-router';
import { DriverImage } from '../../components/DriverImage';
import { Section } from '../../components/Section';
import { request, useCompetitionCommand } from '../competition/api';
import { person } from '../competition/labels';
import styles from '../competition/Competition.module.scss';
import { AwardForm } from './AwardForm';
import { awardTeam } from './CircuitCards';

const origins: Record<AwardOrigin, string> = {
  AUTOMATIC: 'Automático',
  MANUAL: 'Manual',
  HISTORICAL: 'Histórico',
  CORRECTION: 'Corrección manual',
};
const actions: Record<string, string> = {
  CREATE: 'Alta',
  CORRECT: 'Corrección',
  VOID: 'Anulación',
  RESTORE: 'Restauración',
};

function StatusForm({
  path,
  award,
  restore,
  close,
}: {
  path: string;
  award: ManagedAward;
  restore: boolean;
  close: () => void;
}) {
  const [note, setNote] = useState('');
  const command = useCompetitionCommand(close);
  return (
    <form
      className={`${styles.panel} ${styles.stack}`}
      onSubmit={(event) => {
        event.preventDefault();
        if (
          !restore &&
          !window.confirm('¿Anular el galardón y conservar el registro para auditoría?')
        )
          return;
        command.mutate({
          path: `${path}/${encodeURIComponent(award.id)}/${restore ? 'restore' : 'void'}`,
          method: 'POST',
          body: { note },
        });
      }}
    >
      <label className={styles.field}>
        {restore ? 'Motivo de restauración' : 'Motivo de anulación'}
        <input
          required
          minLength={3}
          maxLength={1000}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </label>
      {command.error && (
        <p className={styles.notice} role="alert">
          {command.error.message}
        </p>
      )}
      <div className={styles.actions}>
        <button
          type="submit"
          className={styles.button}
          data-primary="true"
          disabled={command.isPending}
        >
          {restore ? 'Confirmar restauración' : 'Confirmar anulación'}
        </button>
        <button type="button" className={styles.button} onClick={close}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

export function WinnersManager({
  view,
  track,
  close,
}: {
  view: CompetitionView;
  track: CircuitSetting;
  close: () => void;
}) {
  const [action, setAction] = useState<
    { kind: 'edit' | 'void' | 'restore'; award: ManagedAward } | { kind: 'add' }
  >();
  const path = `/tracks/emblematic/${encodeURIComponent(track.id)}/awards`;
  const result = useQuery({
    queryKey: ['tracks', 'awards', track.id],
    queryFn: ({ signal }) => request<AwardManagement>(path, { signal }),
  });
  const cupOrder = new Map(view.cups.map(({ id, number }) => [id, number]));
  const awards = [...(result.data?.awards ?? [])].sort(
    (left, right) => (cupOrder.get(right.cupId ?? '') ?? 0) - (cupOrder.get(left.cupId ?? '') ?? 0),
  );
  const closeAction = () => setAction(undefined);

  return (
    <Section
      title={`Ganadores · ${track.name}`}
      action={
        <button className={styles.button} onClick={close}>
          Cerrar gestión
        </button>
      }
    >
      <div className={`${styles.panel} ${styles.stack}`}>
        <div>
          <button
            type="button"
            className={styles.button}
            data-primary="true"
            onClick={() => setAction({ kind: 'add' })}
          >
            Agregar ganador
          </button>
        </div>
        {result.isPending && <p role="status">Consultando galardones…</p>}
        {result.isError && (
          <p role="alert" className={styles.notice}>
            {result.error.message}
          </p>
        )}
        {result.data &&
          (awards.length ? (
            <div className={styles.scroll}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Piloto</th>
                    <th>Escudería</th>
                    <th>Copa</th>
                    <th>Carrera</th>
                    <th>Origen</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {awards.map((award) => {
                    const cup = view.cups.find(({ id }) => id === award.cupId);
                    const round = cup?.rounds.find((round) =>
                      round.races.some(({ id }) => id === award.raceId),
                    );
                    const race = round?.races.find(({ id }) => id === award.raceId);
                    const driver = person(view, award.driverId);
                    const team = awardTeam(view, award);
                    return (
                      <tr key={award.id}>
                        <td>
                          <Link className={styles.statisticsIdentity} to={`/pilotos/${driver.id}`}>
                            <DriverImage driver={driver} variant="ranking" alt="" />
                            {driver.name}
                          </Link>
                        </td>
                        <td>{team?.name ?? '—'}</td>
                        <td>{cup?.name ?? 'Copa sin identificar'}</td>
                        <td>
                          {race && cup && round ? (
                            <Link
                              to={`/copas/${cup.number}?tab=rounds&race=${encodeURIComponent(race.id)}`}
                            >
                              Ronda {round.number} · Carrera {race.number}
                            </Link>
                          ) : (
                            'Sin carrera identificada'
                          )}
                        </td>
                        <td>
                          {origins[award.origin]}
                          {award.voided && ' · Anulado'}
                          {award.note && (
                            <small
                              className={styles.muted}
                              style={{ display: 'block', whiteSpace: 'normal' }}
                            >
                              {award.note}
                            </small>
                          )}
                        </td>
                        <td>
                          <div className={styles.actions}>
                            {!award.voided && (
                              <>
                                <button
                                  className={styles.button}
                                  onClick={() => setAction({ kind: 'edit', award })}
                                >
                                  Editar ganador
                                </button>
                                <button
                                  className={styles.button}
                                  onClick={() => setAction({ kind: 'void', award })}
                                >
                                  Anular
                                </button>
                              </>
                            )}
                            {award.canRestore && (
                              <button
                                className={styles.button}
                                onClick={() => setAction({ kind: 'restore', award })}
                              >
                                Restaurar
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className={styles.muted}>Sin ganadores registrados.</p>
          ))}
        {action &&
          (action.kind === 'add' || action.kind === 'edit' ? (
            <AwardForm
              key={action.kind === 'add' ? 'new' : action.award.id}
              view={view}
              track={track}
              award={action.kind === 'edit' ? action.award : undefined}
              close={closeAction}
            />
          ) : (
            <StatusForm
              key={`${action.kind}:${action.award.id}`}
              path={path}
              award={action.award}
              restore={action.kind === 'restore'}
              close={closeAction}
            />
          ))}
        {Boolean(result.data?.history.length) && (
          <details>
            <summary>Historial de cambios</summary>
            <ul className={styles.list}>
              {result.data?.history.map((event) => (
                <li key={event.id}>
                  <strong>
                    {actions[event.action]} ·{' '}
                    {new Intl.DateTimeFormat('es-AR', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    }).format(new Date(event.createdAt))}
                  </strong>{' '}
                  · {event.note}
                  {event.before && (
                    <>
                      {' '}
                      · Antes: {person(view, event.before.driverId).name} (
                      {view.cups.find(({ id }) => id === event.before?.cupId)?.name ??
                        'Copa sin identificar'}
                      )
                    </>
                  )}
                  {event.after && (
                    <>
                      {' '}
                      · Después: {person(view, event.after.driverId).name} (
                      {view.cups.find(({ id }) => id === event.after?.cupId)?.name ??
                        'Copa sin identificar'}
                      ){event.after.voided && ' · Anulado'}
                    </>
                  )}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </Section>
  );
}
