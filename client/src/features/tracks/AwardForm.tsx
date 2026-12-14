import { useState } from 'react';
import {
  driversPerCup,
  type CircuitSetting,
  type CompetitionView,
  type ManagedAward,
} from '@ring-racers/shared';
import { Link } from 'react-router';
import { useCompetitionCommand } from '../competition/api';
import { person, team } from '../competition/labels';
import styles from '../competition/Competition.module.scss';

export function AwardForm({
  view,
  track,
  award,
  close,
}: {
  view: CompetitionView;
  track: CircuitSetting;
  award?: ManagedAward;
  close: () => void;
}) {
  const [driverId, setDriverId] = useState(award?.driverId ?? '');
  const [cupId, setCupId] = useState(award?.cupId ?? '');
  const [raceId, setRaceId] = useState(award?.raceId ?? '');
  const [driverSearch, setDriverSearch] = useState('');
  const [cupSearch, setCupSearch] = useState('');
  const [raceSearch, setRaceSearch] = useState('');
  const [note, setNote] = useState(award?.note ?? '');
  const [acknowledgeMismatch, setAcknowledgeMismatch] = useState(false);
  const command = useCompetitionCommand(close);
  const cup = view.cups.find(({ id }) => id === cupId);
  const entry = cup?.entries.find((member) => member.driverId === driverId);
  const races =
    cup?.rounds.flatMap((round) =>
      round.races
        .filter((race) => race.trackId === track.id)
        .map((race) => ({
          ...race,
          label: `Ronda ${round.number} · ${round.name} · Carrera ${race.number}`,
        })),
    ) ?? [];
  const race = races.find(({ id }) => id === raceId);
  const official = race?.results.filter(({ position }) => position === 1) ?? [];
  const mismatch = Boolean(
    driverId &&
    ((cup && !entry) ||
      (race?.results.length === driversPerCup &&
        !official.some((winner) => winner.driverId === driverId))),
  );
  const matches = (label: string, query: string) =>
    label.toLocaleLowerCase('es').includes(query.trim().toLocaleLowerCase('es'));
  const participants = new Set(cup?.entries.map((member) => member.driverId));
  const drivers = view.drivers
    .filter(({ id, name }) => id === driverId || matches(name, driverSearch))
    .sort((a, b) => Number(participants.has(b.id)) - Number(participants.has(a.id)));
  const path = `/tracks/emblematic/${encodeURIComponent(track.id)}/awards`;

  return (
    <form
      className={`${styles.panel} ${styles.stack}`}
      onSubmit={(event) => {
        event.preventDefault();
        command.mutate({
          path: award ? `${path}/${encodeURIComponent(award.id)}` : path,
          method: award ? 'PUT' : 'POST',
          body: {
            driverId,
            cupId: cupId || null,
            raceId: raceId || null,
            note,
            acknowledgeMismatch,
          },
        });
      }}
    >
      <h3 className={styles.cardTitle}>
        {award ? 'Corregir galardón' : 'Agregar ganador'} · {track.name}
      </h3>
      <div className={styles.columns}>
        <div className={styles.stack}>
          <label className={styles.field}>
            Buscar Copa
            <input
              type="search"
              value={cupSearch}
              onChange={(event) => setCupSearch(event.target.value)}
            />
          </label>
          <label className={styles.field}>
            Copa
            <select
              value={cupId}
              onChange={(event) => {
                setCupId(event.target.value);
                setRaceId('');
                setAcknowledgeMismatch(false);
              }}
            >
              <option value="">Copa sin identificar · registro histórico</option>
              {view.cups
                .filter(({ id, name }) => id === cupId || matches(name, cupSearch))
                .map(({ id, name }) => (
                  <option value={id} key={id}>
                    {name}
                  </option>
                ))}
            </select>
          </label>
        </div>
        <div className={styles.stack}>
          <label className={styles.field}>
            Buscar piloto
            <input
              type="search"
              value={driverSearch}
              onChange={(event) => setDriverSearch(event.target.value)}
            />
          </label>
          <label className={styles.field}>
            Piloto
            <select
              required
              value={driverId}
              onChange={(event) => {
                setDriverId(event.target.value);
                setAcknowledgeMismatch(false);
              }}
            >
              <option value="">Seleccioná un piloto</option>
              {drivers.map(({ id, name }) => (
                <option value={id} key={id}>
                  {name}
                  {participants.has(id) && ' · Inscrito'}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      {!cup && (
        <p className={styles.muted}>
          Usá Copa sin identificar sólo si la evidencia histórica todavía no permite ubicar la
          edición.
        </p>
      )}
      {cup && (
        <div className={styles.columns}>
          <label className={styles.field}>
            Buscar carrera
            <input
              type="search"
              value={raceSearch}
              onChange={(event) => setRaceSearch(event.target.value)}
            />
          </label>
          <label className={styles.field}>
            Carrera asociada
            <select
              value={raceId}
              onChange={(event) => {
                setRaceId(event.target.value);
                setAcknowledgeMismatch(false);
              }}
            >
              <option value="">Sin carrera identificada</option>
              {races
                .filter(({ id, label }) => id === raceId || matches(label, raceSearch))
                .map(({ id, label }) => (
                  <option value={id} key={id}>
                    {label}
                  </option>
                ))}
            </select>
          </label>
        </div>
      )}
      {entry && (
        <span>
          Escudería en {cup?.name} · {team(view, entry.teamId)?.name}
        </span>
      )}
      {mismatch && (
        <div className={styles.panel}>
          <p role="alert" className={styles.notice}>
            El piloto no coincide con la inscripción o el P1 oficial.{' '}
            {official.length > 0 &&
              `P1 oficial: ${official.map(({ driverId }) => person(view, driverId).name).join(', ')}.`}
          </p>
          {cup?.status === 'IN_PROGRESS' && race && (
            <Link to={`/administracion/${cup.number}?race=${encodeURIComponent(race.id)}`}>
              Abrir editor de resultados deportivos
            </Link>
          )}
          <label className={styles.compact}>
            <input
              type="checkbox"
              required
              checked={acknowledgeMismatch}
              onChange={(event) => setAcknowledgeMismatch(event.target.checked)}
            />{' '}
            Confirmo la corrección exclusiva del galardón.
          </label>
        </div>
      )}
      <label className={styles.field}>
        Observación o motivo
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
          Guardar galardón
        </button>
        <button type="button" className={styles.button} onClick={close}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
