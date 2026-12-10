import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { ActionLink } from '../../components/ActionLink';
import { DriverImage } from '../../components/DriverImage';
import { EmptyState } from '../../components/EmptyState';
import { Section } from '../../components/Section';
import { SectionPage } from '../../pages/SectionPage';
import { driversQuery } from '../../services/championship';
import { DriverHistory } from '../competition/ParticipantHistory';
import styles from './DriverDirectory.module.scss';

export function DriverDirectory() {
  const { driverId } = useParams();
  const drivers = useQuery(driversQuery);
  const selectedDriver = drivers.data?.find((driver) => driver.id === driverId);

  if (selectedDriver) {
    return (
      <SectionPage title={selectedDriver.name}>
        <div className={styles.back}>
          <ActionLink to="/pilotos">Ver pilotos</ActionLink>
        </div>
        <Section title="Ficha gráfica">
          <dl className={styles.sprites}>
            <div>
              <dt>Retrato</dt>
              <dd>
                <DriverImage driver={selectedDriver} variant="portrait" alt="" />
              </dd>
            </div>
            <div>
              <dt>Icono de clasificación</dt>
              <dd>
                <DriverImage driver={selectedDriver} variant="ranking" alt="" />
              </dd>
            </div>
            <div>
              <dt>Icono de minimapa</dt>
              <dd>
                <DriverImage driver={selectedDriver} variant="minimap" alt="" />
              </dd>
            </div>
          </dl>
        </Section>
        <div className={styles.history}>
          <DriverHistory id={selectedDriver.id} />
        </div>
      </SectionPage>
    );
  }

  if (drivers.isSuccess && !driverId && drivers.data.length) {
    return (
      <SectionPage title="Pilotos">
        <ul className={styles.directory}>
          {drivers.data.map((driver) => (
            <li key={driver.id}>
              <Link className={styles.card} to={`/pilotos/${encodeURIComponent(driver.id)}`}>
                <DriverImage driver={driver} variant="portrait" alt="" />
                <span>{driver.name}</span>
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </SectionPage>
    );
  }

  const message = drivers.isPending
    ? 'Cargando pilotos…'
    : drivers.isError
      ? 'No se pudo consultar el catálogo de pilotos.'
      : driverId
        ? 'No se encontró el piloto.'
        : 'Todavía no hay pilotos registrados.';

  return (
    <SectionPage title="Pilotos">
      <EmptyState
        title={message}
        action={driverId && <ActionLink to="/pilotos">Ver pilotos</ActionLink>}
      />
    </SectionPage>
  );
}
