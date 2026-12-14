import { lazy, Suspense } from 'react';
import type { CompetitionView } from '@ring-racers/shared';
import { Link, useParams } from 'react-router';
import { ActionLink } from '../../components/ActionLink';
import { AssetMark } from '../../components/AssetMark';
import { DriverImage } from '../../components/DriverImage';
import { Section } from '../../components/Section';
import { SectionPage } from '../../pages/SectionPage';
import { CircuitAwards } from '../tracks/CircuitCards';
import { CompetitionData } from './CompetitionData';
import { competingCups, medalCount, person, team, track } from './labels';
import styles from './Competition.module.scss';

const EvolutionChart = lazy(() => import('./EvolutionChart'));

function CurrentLineup({ view, teamId }: { view: CompetitionView; teamId: string }) {
  const lineup = view.drivers.filter((driver) => driver.teamId === teamId);
  return lineup.length ? (
    <ul className={styles.people}>
      {lineup.map((driver) => (
        <li className={styles.compact} key={driver.id}>
          <DriverImage driver={driver} variant="portrait" alt="" />
          <Link className={styles.titleLink} to={`/pilotos/${driver.id}`}>
            {driver.name}
          </Link>
        </li>
      ))}
    </ul>
  ) : (
    <p className={styles.muted}>Sin pilotos asignados.</p>
  );
}

export function TeamsPage() {
  const { teamId } = useParams();
  return (
    <CompetitionData>
      {(view) => {
        if (teamId) {
          const constructor = team(view, teamId);
          return (
            <SectionPage title={constructor?.name ?? 'Escudería'}>
              {constructor ? (
                <div className={styles.stack}>
                  <Section
                    title="Alineación actual"
                    action={
                      <AssetMark kind="team" label={constructor.name} src={constructor.logoPath} />
                    }
                  >
                    <div className={styles.panel}>
                      <CurrentLineup view={view} teamId={teamId} />
                    </div>
                  </Section>
                  <ParticipantHistory view={view} id={teamId} category="teams" />
                  <Section title="Galardones emblemáticos de sus pilotos">
                    <CircuitAwards view={view} teamId={teamId} />
                  </Section>
                </div>
              ) : (
                <p>Escudería inexistente.</p>
              )}
            </SectionPage>
          );
        }
        return (
          <SectionPage title="Escuderías">
            <div className={styles.cards}>
              {view.teams.map((constructor) => (
                <article key={constructor.id} className={`${styles.panel} ${styles.stack}`}>
                  <div className={styles.compact}>
                    <AssetMark kind="team" label={constructor.name} src={constructor.logoPath} />
                    <h2 className={styles.cardTitle}>
                      <Link className={styles.titleLink} to={`/escuderias/${constructor.id}`}>
                        {constructor.name}
                      </Link>
                    </h2>
                  </div>
                  <CurrentLineup view={view} teamId={constructor.id} />
                  <p className={styles.muted}>
                    {medalCount(view, constructor.id, 'teams', 1)} títulos ·{' '}
                    {
                      competingCups(view, constructor.id, 'teams').filter(
                        (cup) => cup.status !== 'PENDING',
                      ).length
                    }{' '}
                    Copas disputadas
                  </p>
                </article>
              ))}
            </div>
          </SectionPage>
        );
      }}
    </CompetitionData>
  );
}

export function DriverHistory({ id }: { id: string }) {
  return (
    <CompetitionData>
      {(view) => {
        const driver = view.drivers.find((entry) => entry.id === id);
        if (!driver) return null;
        const constructor = driver.teamId ? team(view, driver.teamId) : undefined;
        return (
          <div className={styles.stack}>
            <Section title="Escudería actual">
              <div className={`${styles.panel} ${styles.compact}`}>
                {constructor ? (
                  <>
                    <AssetMark kind="team" label={constructor.name} src={constructor.logoPath} />
                    <Link className={styles.titleLink} to={`/escuderias/${constructor.id}`}>
                      {constructor.name}
                    </Link>
                  </>
                ) : (
                  <span className={styles.muted}>Sin escudería asignada.</span>
                )}
              </div>
            </Section>
            <ParticipantHistory view={view} id={id} category="drivers" />
            <Section title="Galardones emblemáticos">
              <CircuitAwards view={view} driverId={id} />
            </Section>
          </div>
        );
      }}
    </CompetitionData>
  );
}

function ParticipantHistory({
  view,
  id,
  category,
}: {
  view: CompetitionView;
  id: string;
  category: 'drivers' | 'teams';
}) {
  const editions = competingCups(view, id, category).filter((cup) => cup.status !== 'PENDING');
  const evolution = [...editions].reverse().flatMap((cup) => {
    const row = cup.standings[category].find((entry) => entry.id === id);
    return row ? [{ label: cup.name, points: row.points, position: row.position }] : [];
  });
  const driver = category === 'drivers';
  const knownWins = editions.reduce(
    (total, cup) => total + ((driver ? cup.stats.driverWins[id] : cup.stats.teamWins[id]) ?? 0),
    0,
  );
  return (
    <div className={styles.stack}>
      <Section title="Trayectoria">
        <div className={styles.panel}>
          {editions.length ? (
            <div className={styles.badges}>
              <span className={styles.badge}>{editions.length} Copas disputadas</span>
              <span className={styles.badge}>{medalCount(view, id, category, 1)} títulos</span>
              <span className={styles.badge}>
                {medalCount(view, id, category, 2)} subcampeonatos
              </span>
              <span className={styles.badge}>{medalCount(view, id, category, 3)} terceros</span>
              <span className={styles.badge}>
                {evolution.reduce((sum, row) => sum + row.points, 0)} pts
              </span>
              <span className={styles.badge}>{knownWins} victorias registradas</span>
            </div>
          ) : (
            <p className={styles.muted}>Sin participaciones registradas.</p>
          )}
        </div>
        {editions.length > 0 && (
          <div className={styles.scroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Copa</th>
                  <th>{driver ? 'Escudería en la Copa' : 'Pilotos inscritos'}</th>
                  <th>Pos.</th>
                  <th>Victorias reg.</th>
                  {!driver && <th>Dobletes reg.</th>}
                  <th>Puntos</th>
                </tr>
              </thead>
              <tbody>
                {editions.map((cup) => {
                  const row = cup.standings[category].find((entry) => entry.id === id);
                  const constructor = team(
                    view,
                    cup.entries.find((entry) => entry.driverId === id)?.teamId ?? '',
                  );
                  const wins = driver ? cup.stats.driverWins[id] : cup.stats.teamWins[id];
                  return (
                    <tr key={cup.id}>
                      <td>
                        <Link to={`/copas/${cup.number}`}>{cup.name}</Link>
                      </td>
                      <td>
                        {driver && constructor ? (
                          <Link to={`/escuderias/${constructor.id}`}>{constructor.name}</Link>
                        ) : (
                          cup.entries
                            .filter((entry) => entry.teamId === id)
                            .map((entry) => person(view, entry.driverId).name)
                            .join(', ')
                        )}
                      </td>
                      <td>
                        {row?.position}
                        {row?.tied && ' ='}
                      </td>
                      <td>{wins ?? (cup.archive ? '—' : 0)}</td>
                      {!driver && <td>{cup.stats.doubles[id] ?? (cup.archive ? '—' : 0)}</td>}
                      <td>{row?.points}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {editions.some((cup) => cup.archive) && (
          <div className={styles.panel}>
            <p className={styles.muted}>
              Las estadísticas de carrera de las Copas históricas reflejan la cobertura del archivo.
            </p>
          </div>
        )}
      </Section>
      {driver && editions.length > 0 && (
        <Section title="Resultados disponibles">
          <div className={styles.panel}>
            {editions.map((cup) => (
              <details key={cup.id}>
                <summary>{cup.name}</summary>
                <ul className={styles.list}>
                  {cup.rounds.flatMap((round) => [
                    ...round.winners
                      .filter(
                        (winner) =>
                          winner.driverId === id &&
                          !round.races.some(
                            (race) => race.number === winner.number && race.results.length,
                          ),
                      )
                      .map((winner) => (
                        <li key={`${round.number}-${winner.number}`}>
                          Ronda {round.number} · Carrera {winner.number} · P1 registrado
                        </li>
                      )),
                    ...round.races.flatMap((race) =>
                      race.results
                        .filter((result) => result.driverId === id)
                        .map((result) => (
                          <li key={race.id}>
                            {track(view, race.trackId)?.name} · P{result.position}
                            {race.results.some(
                              (other) =>
                                other.driverId !== id && other.position === result.position,
                            ) && ' compartido'}{' '}
                            · {result.points} pts
                          </li>
                        )),
                    ),
                  ])}
                </ul>
                <ActionLink to={`/copas/${cup.number}?tab=rounds`}>Ver rondas</ActionLink>
              </details>
            ))}
          </div>
        </Section>
      )}
      {evolution.length > 1 && (
        <Section title="Evolución por Copa">
          <Suspense fallback={<p className={styles.muted}>Cargando gráfico…</p>}>
            <EvolutionChart data={evolution} />
          </Suspense>
        </Section>
      )}
    </div>
  );
}
