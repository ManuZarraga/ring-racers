import { lazy, Suspense, useState } from 'react';
import type { CompetitionView, CupView } from '@ring-racers/shared';
import { Link } from 'react-router';
import { AssetMark } from '../../components/AssetMark';
import { DriverImage } from '../../components/DriverImage';
import { Section } from '../../components/Section';
import { person, team } from './labels';
import styles from './Competition.module.scss';

const EvolutionChart = lazy(() => import('./EvolutionChart'));

export function CupStatistics({ cup, view }: { cup: CupView; view: CompetitionView }) {
  const [category, setCategory] = useState<'drivers' | 'teams'>('drivers');
  const [selected, setSelected] = useState('');
  const participants = cup.standings[category];
  const selectedId = participants.some(({ id }) => id === selected)
    ? selected
    : participants[0]?.id;
  const nameOf = (id: string) =>
    category === 'drivers' ? person(view, id).name : team(view, id)?.name;
  const evolution = cup.cuts
    .filter(({ race }) => race === null)
    .flatMap((cut) => {
      const row = cut[category].find(({ id }) => id === selectedId);
      return row
        ? [
            {
              label: `R${cut.round}${cut.partial ? ' (parcial)' : ''}`,
              points: row.points,
              position: row.position,
            },
          ]
        : [];
    });
  return (
    <div className={styles.stack}>
      {cup.archive && (
        <p className={styles.muted}>
          Las victorias y los dobletes muestran la evidencia registrada. El archivo tiene cobertura
          parcial de podios por carrera.
        </p>
      )}
      <div className={styles.columns}>
        <Section title="Pilotos">
          <div className={styles.scroll}>
            <table className={`${styles.table} ${styles.statisticsTable}`}>
              <thead>
                <tr>
                  <th>Piloto</th>
                  <th>Victorias reg.</th>
                  <th>Podios de carrera</th>
                  <th>Puntos</th>
                </tr>
              </thead>
              <tbody>
                {cup.standings.drivers.map((row) => {
                  const driver = person(view, row.id);
                  return (
                    <tr key={row.id}>
                      <td>
                        <Link className={styles.statisticsIdentity} to={`/pilotos/${row.id}`}>
                          <DriverImage
                            driver={driver}
                            variant="minimap"
                            alt=""
                            fallbackToOtherVariants={false}
                          />
                          {driver.name}
                        </Link>
                      </td>
                      <td>{cup.stats.driverWins[row.id] ?? (cup.archive ? '—' : 0)}</td>
                      <td>{cup.stats.driverRacePodiums[row.id] ?? (cup.archive ? '—' : 0)}</td>
                      <td>{row.points}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Section>
        <Section title="Constructores">
          <div className={styles.scroll}>
            <table className={`${styles.table} ${styles.statisticsTable}`}>
              <thead>
                <tr>
                  <th>Escudería</th>
                  <th>Victorias reg.</th>
                  <th>Dobletes reg.</th>
                  <th>Puntos</th>
                </tr>
              </thead>
              <tbody>
                {cup.standings.teams.map((row) => {
                  const constructor = team(view, row.id);
                  const name = constructor?.name ?? 'Escudería';
                  return (
                    <tr key={row.id}>
                      <td>
                        <Link className={styles.statisticsIdentity} to={`/escuderias/${row.id}`}>
                          <span aria-hidden="true">
                            <AssetMark kind="team" src={constructor?.logoPath} label={name} />
                          </span>
                          {name}
                        </Link>
                      </td>
                      <td>{cup.stats.teamWins[row.id] ?? (cup.archive ? '—' : 0)}</td>
                      <td>{cup.stats.doubles[row.id] ?? (cup.archive ? '—' : 0)}</td>
                      <td>{row.points}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Section>
      </div>
      <Section title="Evolución por ronda">
        <div className={`${styles.panel} ${styles.actions}`}>
          <label className={styles.field}>
            Categoría
            <select
              value={category}
              onChange={(event) => {
                setCategory(event.target.value === 'teams' ? 'teams' : 'drivers');
                setSelected('');
              }}
            >
              <option value="drivers">Pilotos</option>
              <option value="teams">Constructores</option>
            </select>
          </label>
          <label className={styles.field}>
            Participante
            <select value={selectedId ?? ''} onChange={(event) => setSelected(event.target.value)}>
              {participants.map(({ id }) => (
                <option key={id} value={id}>
                  {nameOf(id)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {evolution.length ? (
          <Suspense fallback={<p className={styles.muted}>Cargando gráfico…</p>}>
            <EvolutionChart data={evolution} />
          </Suspense>
        ) : (
          <p className={styles.panel}>Aún no hay resultados para graficar.</p>
        )}
      </Section>
      {view.awards.some(({ cupId }) => cupId === cup.id) && (
        <Section title="Galardones en esta Copa">
          <ul className={styles.list}>
            {view.awards
              .filter(({ cupId }) => cupId === cup.id)
              .map((award) => (
                <li key={award.id}>
                  {person(view, award.driverId).name} ·{' '}
                  {view.emblematicTracks?.find(({ id }) => id === award.trackId)?.name ??
                    view.tracks.find(({ id }) => id === award.trackId)?.name}
                </li>
              ))}
          </ul>
        </Section>
      )}
    </div>
  );
}
