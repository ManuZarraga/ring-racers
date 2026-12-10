import { Flag } from 'lucide-react';
import { ActionLink } from '../components/ActionLink';
import { EmptyState } from '../components/EmptyState';
import { Section } from '../components/Section';
import { SectionPage } from './SectionPage';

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
