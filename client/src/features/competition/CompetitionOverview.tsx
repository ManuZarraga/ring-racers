import { useQuery } from '@tanstack/react-query';
import { Flag, Timer } from 'lucide-react';
import { ActionLink } from '../../components/ActionLink';
import { DriverImage } from '../../components/DriverImage';
import { EmptyState } from '../../components/EmptyState';
import { Section } from '../../components/Section';
import { ActiveCupSummary } from '../cups/ActiveCupSummary';
import { competitionQuery } from './api';
import { orderedRaces, person, track } from './labels';
import { Podiums } from './Podiums';
import { StandingsTables } from './StandingsTables';
import styles from './Competition.module.scss';

export function CompetitionOverview() {
  const query = useQuery(competitionQuery);
  if (query.isPending) return <EmptyState title="Cargando el campeonato…" />;
  if (query.isError)
    return (
      <Section title="Copa en curso">
        <ActiveCupSummary link />
      </Section>
    );
  const view = query.data;
  const active = view.cups.find((cup) => cup.status === 'IN_PROGRESS');

  if (!active) {
    const latest = view.cups.find((cup) => cup.status === 'FINISHED');
    return (
      <div className={styles.stack}>
        <Section
          title={latest ? 'Última Copa finalizada' : 'Copa en curso'}
          icon={<Flag size={17} />}
        >
          {latest ? (
            <EmptyState
              title={latest.name}
              action={<ActionLink to={`/copas/${latest.number}`}>Ver resultados</ActionLink>}
            />
          ) : (
            <ActiveCupSummary link />
          )}
        </Section>
        {latest && <Podiums view={view} cup={latest} leadersOnly />}
        <div className={styles.actions}>
          <ActionLink to="/historia">Ver archivo histórico</ActionLink>
          <ActionLink to="/administracion/nueva">Crear Copa {view.nextCup.number}</ActionLink>
        </div>
      </div>
    );
  }

  const races = orderedRaces(active);
  const last = races.filter((race) => race.results.length > 0).at(-1);
  const next = races.find((race) => !race.results.length);
  const currentRound = active.rounds.find((round) => !round.completed) ?? active.rounds.at(-1);
  const winningDriver = last?.results.find((result) => result.position === 1);
  return (
    <div className={styles.stack}>
      <Section
        title="Copa en curso"
        icon={<Flag size={17} />}
        action={<ActionLink to={`/administracion/${active.number}`}>Cargar resultados</ActionLink>}
      >
        <div className={styles.panel}>
          <h2 className={styles.cardTitle}>{active.name}</h2>
          <p>
            {currentRound?.name} · Ronda {currentRound?.number}
          </p>
          <label className={styles.field}>
            Progreso de la Copa · {active.stats.completedRaces} de {active.stats.totalRaces}{' '}
            carreras
            <progress value={active.stats.completedRaces} max={active.stats.totalRaces || 1} />
          </label>
          <p>
            {active.rounds.filter((round) => round.completed).length} de {active.rounds.length}{' '}
            rondas completadas
          </p>
          <ActionLink to="/copa-en-curso">Abrir Copa en curso</ActionLink>
        </div>
      </Section>
      <div className={styles.columns}>
        <Section title="Última carrera" icon={<Timer size={17} />}>
          {last ? (
            <div className={styles.panel}>
              <strong>{track(view, last.trackId)?.name}</strong>
              {winningDriver && (
                <p className={styles.compact}>
                  <DriverImage
                    driver={person(view, winningDriver.driverId)}
                    variant="portrait"
                    alt=""
                  />
                  Ganó {person(view, winningDriver.driverId).name}
                </p>
              )}
            </div>
          ) : (
            <EmptyState title="Aún no hay resultados" />
          )}
        </Section>
        <Section title="Próxima carrera">
          <EmptyState
            title={
              next
                ? (track(view, next.trackId)?.name ?? 'Circuito pendiente')
                : 'Calendario completado'
            }
            description={next ? `Ronda ${next.round} · Carrera ${next.number}` : undefined}
          />
        </Section>
      </div>
      <StandingsTables
        view={view}
        standings={active.standings}
        previous={active.cuts.filter((cut) => cut.race !== null).at(-2)}
      />
    </div>
  );
}
