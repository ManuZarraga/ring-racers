import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { CompetitionView } from '@ring-racers/shared';
import { EmptyState } from '../../components/EmptyState';
import { competitionQuery } from './api';

export function CompetitionData({ children }: { children: (view: CompetitionView) => ReactNode }) {
  const query = useQuery(competitionQuery);
  if (query.isPending) return <EmptyState title="Cargando el campeonato…" />;
  if (query.isError) return <EmptyState title="No se pudo consultar el campeonato" />;
  return children(query.data);
}
