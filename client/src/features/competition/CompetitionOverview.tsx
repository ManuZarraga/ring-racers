import { useQuery } from '@tanstack/react-query';
import { Flag } from 'lucide-react';
import { ActionLink } from '../../components/ActionLink';
import { EmptyState } from '../../components/EmptyState';
import { Section } from '../../components/Section';
import { ActiveCupSummary } from '../cups/ActiveCupSummary';
import { ActiveCupDashboard } from './ActiveCupDashboard';
import { competitionQuery } from './api';
import { Podiums } from './Podiums';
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
    const pending = view.cups.find((cup) => cup.status === 'PENDING');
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
          {pending && (
            <ActionLink to={`/administracion/${pending.number}`}>
              Configurar {pending.name}
            </ActionLink>
          )}
        </div>
      </div>
    );
  }

  return <ActiveCupDashboard cup={active} view={view} compact />;
}
