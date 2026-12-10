import { CalendarDays, Flag, History, Settings2, Shield, Trophy, UsersRound } from 'lucide-react';
import { ActionLink } from '../components/ActionLink';
import { EmptyState } from '../components/EmptyState';
import { Section } from '../components/Section';
import { SectionPage } from './SectionPage';

export const upcomingSections = {
  teams: {
    title: 'Escuderías',
    icon: Shield,
    status: 'El registro de escuderías está pendiente.',
    details: 'Aquí podrás consultar sus pilotos, copas y campeonatos.',
  },
  drivers: {
    title: 'Pilotos',
    icon: UsersRound,
    status: 'El registro de pilotos está pendiente.',
    details: 'Cada piloto tendrá un perfil con su trayectoria en el campeonato.',
  },
  awards: {
    title: 'Palmarés',
    icon: Trophy,
    status: 'Todavía no hay galardones incorporados.',
    details: 'Esta sección reunirá los trofeos de pilotos y constructores.',
  },
  history: {
    title: 'Historia',
    icon: History,
    status: 'La migración histórica está pendiente.',
    details: 'Los podios del Excel se incorporarán junto a las copas celebradas.',
  },
  cups: {
    title: 'Copas',
    icon: CalendarDays,
    status: 'Todavía no hay copas incorporadas.',
    details: 'La creación de copas estará disponible cuando se habilite la gestión del calendario.',
  },
  admin: {
    title: 'Administración',
    icon: Settings2,
    status: 'Las herramientas de gestión están pendientes.',
    details: 'La primera herramienta administrativa será el registro de pilotos y escuderías.',
  },
};

export function UpcomingSection({ section }: { section: keyof typeof upcomingSections }) {
  const { title, icon: Icon, status, details } = upcomingSections[section];

  return (
    <SectionPage title={title}>
      <Section title="Disponibilidad" icon={<Icon size={17} />}>
        <EmptyState title={status} description={details} />
      </Section>
    </SectionPage>
  );
}

export function NotFound() {
  return (
    <SectionPage title="Página no encontrada">
      <Section title="Navegación" icon={<Flag size={17} />}>
        <EmptyState
          title="La dirección solicitada no está disponible."
          action={<ActionLink to="/">Volver al inicio</ActionLink>}
        />
      </Section>
    </SectionPage>
  );
}
