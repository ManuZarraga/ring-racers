import type { CompetitionView, RoundView } from '@ring-racers/shared';
import { Flag, FlagTriangleRight } from 'lucide-react';
import { Link } from 'react-router';
import { ActionLink } from '../../components/ActionLink';
import { DriverImage } from '../../components/DriverImage';
import { Section } from '../../components/Section';
import { person } from './labels';
import styles from './RoundWinners.module.scss';

export function RoundWinners({ round, view }: { round?: RoundView; view: CompetitionView }) {
  return (
    <Section
      icon={<FlagTriangleRight size={17} />}
      title={round ? `Ganadores P1 · Ronda ${round.number} · ${round.name}` : 'Ganadores P1'}
    >
      {round?.races.length ? (
        <>
          <ol className={styles.races} aria-label="Carreras de la ronda">
            {round.races.map((race) => {
              const winners = race.results
                .filter(({ position }) => position === 1)
                .map(({ driverId }) => person(view, driverId));
              const names = winners.map((driver) => (
                <Link
                  key={driver.id}
                  className={styles.name}
                  to={`/pilotos/${driver.id}`}
                  title={driver.name}
                >
                  {driver.name}
                </Link>
              ));
              return (
                <li key={race.id} className={styles.card} data-pending={!winners.length}>
                  <small aria-label={`Carrera ${race.number}`}>C{race.number}</small>
                  {winners.length ? (
                    <>
                      <div className={styles.icons}>
                        {winners.map((driver) => (
                          <DriverImage
                            key={driver.id}
                            driver={driver}
                            variant="minimap"
                            alt={driver.name}
                            fallbackToOtherVariants={false}
                          />
                        ))}
                      </div>
                      {winners.length > 2 ? (
                        <details className={styles.names}>
                          <summary>{winners.length} pilotos</summary>
                          {names}
                        </details>
                      ) : (
                        <div className={styles.names}>{names}</div>
                      )}
                      <strong>{winners.length > 1 ? 'P1 compartido' : 'P1'}</strong>
                    </>
                  ) : (
                    <>
                      <Flag size={18} aria-hidden="true" />
                      <span>Pendiente</span>
                    </>
                  )}
                </li>
              );
            })}
          </ol>
          <div className={styles.footer}>
            <ActionLink to="?tab=rounds">Ver resultados de las rondas</ActionLink>
          </div>
        </>
      ) : (
        <p className={styles.empty}>Aún no hay carreras en esta ronda.</p>
      )}
    </Section>
  );
}
