import { useSearchParams, useParams, Link } from 'react-router';
import type { CompetitionView, CupView } from '@ring-racers/shared';
import { ActionLink } from '../../components/ActionLink';
import { AssetMark } from '../../components/AssetMark';
import { DriverImage } from '../../components/DriverImage';
import { EmptyState } from '../../components/EmptyState';
import { GameCupHeader } from '../../components/GameCupHeader';
import { Section } from '../../components/Section';
import { SectionPage } from '../../pages/SectionPage';
import { ActiveCupDashboard, currentRound } from './ActiveCupDashboard';
import { CompetitionData } from './CompetitionData';
import { CupParticipants } from './CupParticipants';
import { CupRounds } from './CupRounds';
import { CupStatistics } from './CupStatistics';
import { person, statusText, team } from './labels';
import { Podiums } from './Podiums';
import { RoundWinners } from './RoundWinners';
import { standingComparison, standingCutKey } from './standing-cuts';
import { StandingsTables } from './StandingsTables';
import styles from './Competition.module.scss';

function CupRoundHeaders({
  cup,
  view,
  showStatus = false,
}: {
  cup: CupView;
  view: CompetitionView;
  showStatus?: boolean;
}) {
  return (
    <ol className={styles.cupRoundHeaders} aria-label="Cups de esta edición">
      {cup.rounds.map((round) => {
        const gameCup = view.gameCups.find(({ id }) => id === round.gameCupId);
        return (
          <li key={round.number}>
            <small>Ronda {round.number}</small>
            {gameCup ? (
              <GameCupHeader gameCup={gameCup} variant="compact" />
            ) : (
              <span>{round.name}</span>
            )}
            {showStatus && <small>{round.completed ? 'Completada' : 'Pendiente'}</small>}
          </li>
        );
      })}
    </ol>
  );
}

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
                    <CupRoundHeaders cup={cup} view={view} />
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
  const requestedTab = params.get('tab') ?? 'summary';
  const activeTab = Object.hasOwn(tabs, requestedTab) ? requestedTab : 'summary';
  const requestedCut = params.get('cut');
  const cut =
    cup.cuts.find((row) => standingCutKey(row) === requestedCut) ??
    (requestedCut && /^\d+$/.test(requestedCut) ? cup.cuts[Number(requestedCut)] : undefined);
  const round = currentRound(cup);
  const live = cup.status === 'IN_PROGRESS';
  const title =
    live && cup.name !== `Copa ${cup.number}` ? `Copa ${cup.number} · ${cup.name}` : cup.name;

  return (
    <SectionPage title={title}>
      <div className={styles.stack}>
        <div className={styles.bar}>
          <div className={styles.actions} aria-label="Secciones de la Copa">
            {Object.entries(tabs).map(([id, title]) => (
              <button
                key={id}
                type="button"
                className={`${styles.button} ${styles.cupTab}`}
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
            {live && (
              <span className={styles.muted}>
                {round ? `Ronda ${round.number} · ${round.name}` : 'Calendario completado'}
              </span>
            )}
            {!cup.archive && (
              <ActionLink to={`/administracion/${cup.number}`}>Gestionar Copa</ActionLink>
            )}
          </div>
        </div>
        {activeTab === 'standings' ? (
          <>
            <label className={styles.field}>
              Corte de la clasificación
              <select
                value={cut ? standingCutKey(cut) : 'current'}
                onChange={(event) => setParams({ tab: 'standings', cut: event.target.value })}
              >
                <option value="current">
                  {cup.status === 'FINISHED' ? 'Clasificación final' : 'Clasificación actual'}
                </option>
                {cup.cuts.map((row) => (
                  <option key={standingCutKey(row)} value={standingCutKey(row)}>
                    Ronda {row.round}
                    {row.race ? ` · Carrera ${row.race}` : ' · Acumulada'}
                    {row.partial ? ' (parcial)' : ''}
                  </option>
                ))}
              </select>
            </label>
            <StandingsTables
              view={view}
              standings={cut ?? cup.standings}
              comparison={standingComparison(cup, cut)}
            />
          </>
        ) : activeTab === 'rounds' ? (
          <CupRounds cup={cup} view={view} />
        ) : activeTab === 'stats' ? (
          <CupStatistics cup={cup} view={view} />
        ) : live ? (
          <ActiveCupDashboard view={view} cup={cup} />
        ) : (
          <>
            {cup.status === 'FINISHED' && <Podiums view={view} cup={cup} />}
            <div className={styles.columns}>
              <div className={styles.stack}>
                <Section title="Rondas">
                  <CupRoundHeaders cup={cup} view={view} showStatus />
                </Section>
                {cup.status === 'FINISHED' && !cup.archive && (
                  <RoundWinners round={cup.rounds.at(-1)} view={view} />
                )}
              </div>
              <CupParticipants cup={cup} view={view} />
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
