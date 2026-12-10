import { useSearchParams, useParams, Link } from 'react-router';
import type { CompetitionView, CupView } from '@ring-racers/shared';
import { ActionLink } from '../../components/ActionLink';
import { AssetMark } from '../../components/AssetMark';
import { DriverImage } from '../../components/DriverImage';
import { EmptyState } from '../../components/EmptyState';
import { Section } from '../../components/Section';
import { SectionPage } from '../../pages/SectionPage';
import { CompetitionData } from './CompetitionData';
import { CupRounds } from './CupRounds';
import { CupStatistics } from './CupStatistics';
import { person, statusText, team } from './labels';
import { Podiums } from './Podiums';
import { StandingsTables } from './StandingsTables';
import styles from './Competition.module.scss';

export function CupsPage() {
  return (
    <SectionPage title="Copas">
      <CompetitionData>
        {(view) => (
          <div className={styles.stack}>
            <div className={styles.actions}>
              <ActionLink to="/administracion/nueva">Crear Copa {view.nextCup.number}</ActionLink>
            </div>
            {!view.cups.length && <EmptyState title="Todavía no hay Copas registradas" />}
            <div className={styles.cards}>
              {view.cups.map((cup) => {
                const pilot = cup.standings.drivers.find((row) => row.position === 1 && !row.tied);
                const constructor = cup.standings.teams.find(
                  (row) => row.position === 1 && !row.tied,
                );
                return (
                  <article key={cup.id} className={`${styles.panel} ${styles.stack}`}>
                    <div className={styles.bar}>
                      <h2 className={styles.cardTitle}>
                        <Link className={styles.titleLink} to={`/copas/${cup.number}`}>
                          {cup.name}
                        </Link>
                      </h2>
                      <span className={styles.badge} data-status={cup.status}>
                        {statusText[cup.status]}
                      </span>
                    </div>
                    {cup.status === 'FINISHED' && (
                      <ul className={styles.people}>
                        {pilot ? (
                          <li className={styles.compact}>
                            <DriverImage
                              driver={person(view, pilot.id)}
                              variant="portrait"
                              alt=""
                            />
                            <Link to={`/pilotos/${pilot.id}`}>{person(view, pilot.id).name}</Link>
                            <strong>{pilot.points} pts</strong>
                          </li>
                        ) : (
                          <li>Primer puesto de pilotos empatado</li>
                        )}
                        {constructor ? (
                          <li className={styles.compact}>
                            <AssetMark
                              kind="team"
                              src={team(view, constructor.id)?.logoPath}
                              label={team(view, constructor.id)?.name ?? 'Escudería'}
                            />
                            <Link to={`/escuderias/${constructor.id}`}>
                              {team(view, constructor.id)?.name}
                            </Link>
                            <strong>{constructor.points} pts</strong>
                          </li>
                        ) : (
                          <li>Primer puesto de constructores empatado</li>
                        )}
                      </ul>
                    )}
                    <ol className={`${styles.list} ${styles.muted}`}>
                      {cup.rounds.map((round) => (
                        <li key={round.number}>{round.name}</li>
                      ))}
                    </ol>
                    <div>
                      <ActionLink to={`/copas/${cup.number}`}>Ver Copa</ActionLink>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </CompetitionData>
    </SectionPage>
  );
}

const tabs = {
  summary: 'Resumen',
  standings: 'Standings',
  rounds: 'Rondas',
  stats: 'Estadísticas',
} as const;

function CupDetail({ cup, view }: { cup: CupView; view: CompetitionView }) {
  const [params, setParams] = useSearchParams();
  const activeTab = params.get('tab') ?? 'summary';
  const cutIndex = Number(params.get('cut') ?? '-1');
  const cut = cutIndex >= 0 ? cup.cuts[cutIndex] : undefined;
  const raceCuts = cup.cuts.filter((row) => row.race !== null);
  const before = cut?.race
    ? cup.cuts
        .slice(0, cutIndex)
        .filter((row) => row.race !== null)
        .at(-1)
    : raceCuts.at(-2);

  return (
    <SectionPage title={cup.name}>
      <div className={styles.stack}>
        <div className={styles.bar}>
          <div className={styles.actions} aria-label="Secciones de la Copa">
            {Object.entries(tabs).map(([id, title]) => (
              <button
                key={id}
                type="button"
                className={styles.button}
                aria-pressed={activeTab === id}
                onClick={() => setParams({ tab: id })}
              >
                {title}
              </button>
            ))}
          </div>
          <div className={styles.actions}>
            <span className={styles.badge} data-status={cup.status}>
              {statusText[cup.status]}
            </span>
            {cup.status !== 'FINISHED' && (
              <ActionLink to={`/administracion/${cup.number}`}>Gestionar Copa</ActionLink>
            )}
          </div>
        </div>
        {activeTab === 'standings' ? (
          <>
            <label className={styles.field}>
              Corte de la clasificación
              <select
                value={cutIndex}
                onChange={(event) => setParams({ tab: 'standings', cut: event.target.value })}
              >
                <option value="-1">
                  {cup.status === 'FINISHED' ? 'Clasificación final' : 'Clasificación actual'}
                </option>
                {cup.cuts.map((row, index) => (
                  <option key={`${row.round}:${row.race}`} value={index}>
                    Ronda {row.round}
                    {row.race ? ` · Carrera ${row.race}` : ' · Acumulada'}
                  </option>
                ))}
              </select>
            </label>
            <StandingsTables
              view={view}
              standings={cut ?? cup.standings}
              previous={cup.archive || (cut && cut.race === null) ? undefined : before}
            />
          </>
        ) : activeTab === 'rounds' ? (
          <CupRounds cup={cup} view={view} />
        ) : activeTab === 'stats' ? (
          <CupStatistics cup={cup} view={view} />
        ) : (
          <>
            {cup.status === 'FINISHED' && <Podiums view={view} cup={cup} />}
            <div className={styles.columns}>
              <Section title="Rondas">
                <ol className={styles.list}>
                  {cup.rounds.map((round) => (
                    <li key={round.number}>
                      {round.name} · {round.completed ? 'Completada' : 'Pendiente'}
                    </li>
                  ))}
                </ol>
              </Section>
              <Section title="Participantes">
                <ul className={styles.list}>
                  {cup.standings.teams.map(({ id }) => (
                    <li key={id}>
                      <Link to={`/escuderias/${id}`}>{team(view, id)?.name}</Link>
                      <span className={styles.muted}>
                        {' '}
                        ·{' '}
                        {cup.entries
                          .filter((entry) => entry.teamId === id)
                          .map((entry) => person(view, entry.driverId).name)
                          .join(', ')}
                      </span>
                    </li>
                  ))}
                </ul>
              </Section>
            </div>
            <div>
              {cup.archive ? (
                <p className={styles.muted}>
                  Archivo oficial con{' '}
                  {Object.values(cup.stats.driverWins).reduce((sum, wins) => sum + wins, 0)}{' '}
                  ganadores de carrera identificados.
                </p>
              ) : (
                <p className={styles.muted}>
                  {cup.stats.completedRaces} de {cup.stats.totalRaces} carreras con resultado.
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </SectionPage>
  );
}

export function CupPage({ active = false }: { active?: boolean }) {
  const { cupNumber } = useParams();
  return (
    <CompetitionData>
      {(view) => {
        const cup = view.cups.find((edition) =>
          active ? edition.status === 'IN_PROGRESS' : edition.number === Number(cupNumber),
        );
        return cup ? (
          <CupDetail key={cup.id} view={view} cup={cup} />
        ) : (
          <SectionPage title={active ? 'Copa en curso' : 'Copa'}>
            <EmptyState
              title={active ? 'Todavía no hay una Copa activa' : 'No se encontró la Copa'}
              action={<ActionLink to="/copas">Ver Copas</ActionLink>}
            />
          </SectionPage>
        );
      }}
    </CompetitionData>
  );
}
