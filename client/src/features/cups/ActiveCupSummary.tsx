import { useQuery } from '@tanstack/react-query';
import { Flag } from 'lucide-react';
import { ActionLink } from '../../components/ActionLink';
import { EmptyState } from '../../components/EmptyState';
import { dashboardQuery } from '../../services/championship';

export function ActiveCupSummary({ link = false }: { link?: boolean }) {
  const summary = useQuery(dashboardQuery);

  if (summary.isPending) return <EmptyState title="Consultando la copa en curso…" />;
  if (summary.isError) {
    return (
      <EmptyState
        title="No se pudo consultar la copa en curso"
        description="Comprobá la conexión con el servidor local."
      />
    );
  }
  if (!summary.data.activeCup) {
    return (
      <EmptyState
        icon={<Flag size={20} />}
        title="Todavía no hay una copa activa"
        description="El tablero mostrará las clasificaciones y carreras cuando haya una copa en curso."
        action={<ActionLink to="/copas">Ver copas</ActionLink>}
      />
    );
  }
  const { name, number } = summary.data.activeCup;
  return (
    <EmptyState
      icon={<Flag size={20} />}
      title={name}
      description={`Copa ${number} en curso`}
      action={link && <ActionLink to="/copa-en-curso">Abrir copa</ActionLink>}
    />
  );
}
