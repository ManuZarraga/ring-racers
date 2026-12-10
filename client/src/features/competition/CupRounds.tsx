import type { CompetitionView, CupView } from '@ring-racers/shared';
import { Link } from 'react-router';
import { DriverImage } from '../../components/DriverImage';
import { Section } from '../../components/Section';
import { person, track } from './labels';
import { RaceResults } from './RaceResults';
import { StandingsTables } from './StandingsTables';
import styles from './Competition.module.scss';

export function CupRounds({ cup, view }: { cup: CupView; view: CompetitionView }) {
  return (
    <div className={styles.stack}>
      {cup.archive && (
        <p className={styles.muted}>
          El archivo contiene los ganadores registrados por carrera y puntos agregados por ronda.
          Los números omitidos corresponden a posiciones sin ganador identificado.
        </p>
      )}
      {cup.rounds.map((round) => {
        const image = view.gameCups.find(({ id }) => id === round.gameCupId)?.imagePath;
        const cut = cup.cuts.find((entry) => entry.round === round.number && entry.race === null);
        return (
          <Section
            key={round.number}
            title={`Ronda ${round.number} · ${round.name}`}
            action={
              <span className={styles.badge}>{round.completed ? 'Completada' : 'Pendiente'}</span>
            }
          >
            <div className={`${styles.panel} ${styles.stack}`}>
              {image && <img className={styles.trackImage} src={image} alt="" />}
              {round.winners.length > 0 && (
                <div>
                  <h3>Ganadores P1</h3>
                  <ol className={styles.winnerList}>
                    {round.winners.map((winner) => {
                      const driver = person(view, winner.driverId);
                      return (
                        <li key={winner.number}>
                          <span className={styles.position}>C{winner.number}</span>
                          <DriverImage driver={driver} variant="minimap" alt="" />
                          <Link to={`/pilotos/${winner.driverId}`}>{driver.name}</Link>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}
              {round.races.map((race) => (
                <details key={race.id}>
                  <summary>
                    Carrera {race.number} · {track(view, race.trackId)?.name} ·{' '}
                    {race.results.length ? 'Resultado registrado' : 'Pendiente'}
                  </summary>
                  <RaceResults race={race} cup={cup} view={view} />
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
                  <summary>Clasificación acumulada</summary>
                  <StandingsTables view={view} standings={cut} />
                </details>
              )}
            </div>
          </Section>
        );
      })}
    </div>
  );
}
