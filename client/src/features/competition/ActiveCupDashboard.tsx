import type { CompetitionView, CupView } from '@ring-racers/shared';
import { CircleCheck, Clock3, Flag, FlagTriangleRight, PlayCircle, Trophy } from 'lucide-react';
import { Link } from 'react-router';
import { ActionLink } from '../../components/ActionLink';
import { DriverImage } from '../../components/DriverImage';
import { GameCupHeader } from '../../components/GameCupHeader';
import { Section } from '../../components/Section';
import { orderedRaces, person, track } from './labels';
import { standingComparison } from './standing-cuts';
import { DriverStandings, TeamStandings } from './StandingsTables';
import styles from './ActiveCupDashboard.module.scss';

type DashboardProps = { cup: CupView; view: CompetitionView };

export function currentRound(cup: CupView) {
  return cup.rounds.find((round) => !round.completed);
}

function RaceHighlights({ cup, view }: DashboardProps) {
  const races = orderedRaces(cup);
  const last = races.filter((race) => race.results.length).at(-1);
  const next = races.find((race) => !race.results.length);
  const winner = last?.results.find((result) => result.position === 1);
  const nextTrack = next && track(view, next.trackId);
  const raceLabel = ({ number, round }: (typeof races)[number]) =>
    `Ronda ${round} · ${cup.rounds.find((item) => item.number === round)?.name ?? ''} · Carrera ${number}`;

  return (
    <div className={styles.highlights}>
      <div>
        <h3>
          <Trophy size={15} aria-hidden="true" /> Última carrera
        </h3>
        {last ? (
          <>
            {winner && (
              <Link className={styles.winner} to={`/pilotos/${winner.driverId}`}>
                <DriverImage driver={person(view, winner.driverId)} variant="portrait" alt="" />
                <span>
                  <small>Ganador</small>
                  <strong>{person(view, winner.driverId).name}</strong>
                </span>
              </Link>
            )}
            <small>
              {track(view, last.trackId)?.name} · {raceLabel(last)}
            </small>
          </>
        ) : (
          <p>Aún no hay resultados.</p>
        )}
      </div>
      <div>
        <h3>
          <FlagTriangleRight size={15} aria-hidden="true" /> Próxima carrera
        </h3>
        {next ? (
          <div className={styles.next}>
            {nextTrack?.imagePath && <img src={nextTrack.imagePath} alt="" />}
            <div>
              <strong>{nextTrack?.name ?? 'Circuito pendiente'}</strong>
              <small>{raceLabel(next)}</small>
            </div>
          </div>
        ) : (
          <>
            <p>Calendario completado.</p>
            <ActionLink to={`/administracion/${cup.number}#cierre`}>Revisar cierre</ActionLink>
          </>
        )}
      </div>
    </div>
  );
}

function CupProgress({ cup, view }: DashboardProps) {
  const round = currentRound(cup);
  const { completedRaces, totalRaces } = cup.stats;
  const percent = new Intl.NumberFormat('es-AR', {
    style: 'percent',
    maximumFractionDigits: 1,
  }).format(totalRaces ? completedRaces / totalRaces : 0);
  return (
    <div className={styles.feature}>
      <Section title="Copa en curso" icon={<Flag size={18} />}>
        <div className={styles.featureBody}>
          <div className={styles.progress}>
            <strong className={styles.cupNumber}>
              Copa <span>{cup.number}</span>
            </strong>
            {cup.name !== `Copa ${cup.number}` && <p>{cup.name}</p>}
            <div className={styles.roundNow}>
              {round ? `Ronda ${round.number} · ${round.name}` : 'Rondas completadas'}
            </div>
            <div className={styles.progressLabel}>
              <span>
                {completedRaces} de {totalRaces} carreras completadas <strong>{percent}</strong>
              </span>
              <progress
                aria-label="Progreso de la Copa"
                value={completedRaces}
                max={totalRaces || 1}
              />
            </div>
            <p>
              {cup.rounds.filter((item) => item.completed).length} de {cup.rounds.length} rondas
              completadas
            </p>
            <div className={styles.links}>
              <ActionLink to="/copa-en-curso">Ver Copa en curso</ActionLink>
              <Link to={`/administracion/${cup.number}`}>Cargar resultados</Link>
            </div>
          </div>
          <RaceHighlights cup={cup} view={view} />
        </div>
      </Section>
    </div>
  );
}

function RoundProgress({ cup, view }: DashboardProps) {
  const roundInProgress = currentRound(cup);
  const lastCompleted = cup.rounds.filter((round) => round.completed).at(-1);
  const featured = lastCompleted ?? roundInProgress;
  return (
    <div className={styles.rounds}>
      <Section title="Progreso de la Copa" icon={<Flag size={17} />}>
        <ol className={styles.timeline}>
          {cup.rounds.map((round) => {
            const state = round.completed ? 'done' : round === roundInProgress ? 'current' : 'next';
            const Icon = state === 'done' ? CircleCheck : state === 'current' ? PlayCircle : Clock3;
            const done = round.races.filter((race) => race.results.length).length;
            const gameCup = view.gameCups.find(({ id }) => id === round.gameCupId);
            return (
              <li
                key={round.number}
                data-state={state}
                aria-current={state === 'current' ? 'step' : undefined}
              >
                <Icon size={18} aria-hidden="true" />
                <div>
                  <div className={styles.roundDetails}>
                    <div>
                      <div className={styles.roundIdentity}>
                        <strong>Ronda {round.number}</strong>
                        {gameCup ? (
                          <GameCupHeader gameCup={gameCup} variant="compact" />
                        ) : (
                          <span>{round.name}</span>
                        )}
                      </div>
                      <small>
                        {done}/{round.races.length} carreras
                      </small>
                    </div>
                    <span>
                      {state === 'done'
                        ? 'Completada'
                        : state === 'current'
                          ? 'En curso'
                          : 'Pendiente'}
                    </span>
                  </div>
                  <div className={styles.segments} aria-hidden="true">
                    {round.races.map((race) => (
                      <span key={race.id} data-complete={Boolean(race.results.length)} />
                    ))}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        <div className={styles.roundLink}>
          <ActionLink to="?tab=rounds">Ver rondas</ActionLink>
        </div>
      </Section>
      <Section
        icon={<FlagTriangleRight size={17} />}
        title={
          featured ? `Ganadores P1 · Ronda ${featured.number} · ${featured.name}` : 'Ganadores P1'
        }
      >
        {featured && !lastCompleted && (
          <p className={styles.noWinners}>Ronda en curso · resultados parciales</p>
        )}
        {!featured?.winners.length ? (
          <p className={styles.noWinners}>Aún no hay ganadores en esta ronda.</p>
        ) : (
          <ol
            className={styles.p1List}
            aria-label={lastCompleted ? 'Última ronda completada' : 'Ronda en curso'}
          >
            {featured.winners.map((winner) => {
              const driver = person(view, winner.driverId);
              return (
                <li key={winner.number}>
                  <small>C{winner.number}</small>
                  <DriverImage driver={driver} variant="minimap" alt="" />
                  <Link to={`/pilotos/${winner.driverId}`}>{driver.name}</Link>
                  <strong>P1</strong>
                </li>
              );
            })}
          </ol>
        )}
        {Boolean(featured?.winners.length) && (
          <div className={styles.roundLink}>
            <ActionLink to="?tab=rounds">Ver resultados de las rondas</ActionLink>
          </div>
        )}
      </Section>
    </div>
  );
}

export function ActiveCupDashboard({
  cup,
  view,
  compact = false,
}: DashboardProps & { compact?: boolean }) {
  const tableProps = {
    view,
    standings: cup.standings,
    comparison: standingComparison(cup),
    density: compact ? 'compact' : 'dense',
    href: compact ? '/copa-en-curso?tab=standings' : undefined,
  } as const;
  return (
    <div className={styles.grid} data-compact={compact}>
      {compact ? <CupProgress cup={cup} view={view} /> : <RoundProgress cup={cup} view={view} />}
      <DriverStandings {...tableProps} />
      <TeamStandings {...tableProps} />
    </div>
  );
}
