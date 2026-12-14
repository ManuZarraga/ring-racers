import type { CompetitionView, CupView, Winner } from '@ring-racers/shared';
import { Star } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { DriverImage } from '../../components/DriverImage';
import { GameCupHeader } from '../../components/GameCupHeader';
import { Section } from '../../components/Section';
import { person, track } from './labels';
import { RaceResults } from './RaceResults';
import { standingComparison } from './standing-cuts';
import { StandingsTables } from './StandingsTables';
import styles from './Competition.module.scss';

export function CupRounds({ cup, view }: { cup: CupView; view: CompetitionView }) {
  const [params] = useSearchParams();
  return (
    <div className={styles.stack}>
      {cup.archive && (
        <p className={styles.muted}>
          El archivo contiene los ganadores registrados por carrera y puntos agregados por ronda.
          Los números omitidos corresponden a posiciones sin ganador identificado.
        </p>
      )}
      {cup.rounds.map((round) => {
        const gameCup = view.gameCups.find(({ id }) => id === round.gameCupId);
        const cut = cup.cuts.find((entry) => entry.round === round.number && entry.race === null);
        const winnersByRace = new Map<number, Winner[]>();
        for (const winner of round.winners) {
          const recorded = winnersByRace.get(winner.number);
          if (recorded) recorded.push(winner);
          else winnersByRace.set(winner.number, [winner]);
        }
        return (
          <Section
            key={round.number}
            title={`Ronda ${round.number} · ${round.name}`}
            action={
              <span className={styles.badge}>
                {round.completed ? 'Completada' : cut ? 'Parcial' : 'Pendiente'}
              </span>
            }
          >
            <div className={`${styles.panel} ${styles.stack}`}>
              {gameCup && <GameCupHeader gameCup={gameCup} />}
              {gameCup?.imagePath && (
                <img className={styles.trackImage} src={gameCup.imagePath} alt="" />
              )}
              {round.winners.length > 0 && (
                <div>
                  <h3>Ganadores P1</h3>
                  <ol className={styles.winnerList}>
                    {Array.from(winnersByRace, ([number, winners]) => (
                      <li key={number}>
                        <span className={styles.position}>C{number}</span>
                        <div className={styles.winnerPilots}>
                          {winners.map(({ driverId }) => (
                            <Link
                              key={driverId}
                              className={styles.compact}
                              to={`/pilotos/${driverId}`}
                            >
                              <DriverImage
                                driver={person(view, driverId)}
                                variant="minimap"
                                alt=""
                              />
                              {person(view, driverId).name}
                            </Link>
                          ))}
                          {winners.length > 1 && (
                            <small className={styles.position}>P1 compartido</small>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              {round.races.map((race) => (
                <details
                  key={`${race.id}:${params.get('race') === race.id}`}
                  open={params.get('race') === race.id || undefined}
                >
                  <summary>
                    Carrera {race.number} · {track(view, race.trackId)?.name} ·{' '}
                    {race.results.length ? 'Resultado registrado' : 'Pendiente'}
                    {track(view, race.trackId)?.isEmblematic && (
                      <Star
                        size={13}
                        className={styles.position}
                        aria-label="Circuito emblemático"
                      />
                    )}
                  </summary>
                  <RaceResults race={race} cup={cup} view={view} />
                  {view.awards
                    .filter(({ raceId }) => raceId === race.id)
                    .map((award) => (
                      <p className={styles.muted} key={award.id}>
                        Galardón emblemático ·{' '}
                        <Link to={`/pilotos/${award.driverId}`}>
                          {person(view, award.driverId).name}
                        </Link>
                      </p>
                    ))}
                </details>
              ))}
              {round.scores.length > 0 && (
                <details>
                  <summary>Puntos de la ronda</summary>
                  <div className={styles.scroll}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Icono</th>
                          <th>Piloto</th>
                          <th>Puntos</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...round.scores]
                          .sort((a, b) => b.points - a.points)
                          .map(({ driverId, points }) => {
                            const driver = person(view, driverId);
                            return (
                              <tr key={driverId}>
                                <td>
                                  <DriverImage driver={driver} variant="ranking" alt="" />
                                </td>
                                <td>
                                  <Link to={`/pilotos/${driverId}`}>{driver.name}</Link>
                                </td>
                                <td>{points}</td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </details>
              )}
              {cut && (
                <details>
                  <summary>Clasificación acumulada{cut.partial ? ' (parcial)' : ''}</summary>
                  <StandingsTables
                    view={view}
                    standings={cut}
                    comparison={standingComparison(cup, cut)}
                  />
                </details>
              )}
            </div>
          </Section>
        );
      })}
    </div>
  );
}
