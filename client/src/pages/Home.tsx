import { Flag, Route, Timer, Trophy, UsersRound } from 'lucide-react';
import { ActionLink } from '../components/ActionLink';
import { AssetMark } from '../components/AssetMark';
import { EmptyState } from '../components/EmptyState';
import { Section } from '../components/Section';
import { ActiveCupSummary } from '../features/cups/ActiveCupSummary';
import { EmblematicTracks } from '../features/tracks/EmblematicTracks';
import styles from './Home.module.scss';

export function Home() {
  return (
    <div className={styles.dashboard}>
      <header className={styles.hero}>
        <div className={styles.heroImage} aria-hidden="true">
          <img src="/assets/tracks/RR_SpeedHighway_PICTURE.png" alt="" />
        </div>
        <div className={styles.heroCopy}>
          <h1>
            Ring Racers <span>Championship</span>
          </h1>
          <p>Campeonato de pilotos y constructores</p>
        </div>
      </header>

      <Section title="Copa en curso" icon={<Flag size={17} />}>
        <ActiveCupSummary link />
      </Section>

      <div className={styles.overview}>
        <Section title="Pilotos" icon={<UsersRound size={17} />}>
          <EmptyState
            icon={<AssetMark kind="driver" label="Piloto" />}
            title="Sin clasificación disponible"
          />
        </Section>
        <Section title="Constructores" icon={<Trophy size={17} />}>
          <EmptyState
            icon={<AssetMark kind="team" label="Escudería" />}
            title="Sin clasificación disponible"
          />
        </Section>
        <Section title="Carreras" icon={<Timer size={17} />}>
          <EmptyState title="Calendario por publicar" />
        </Section>
      </div>

      <Section
        title="Circuitos emblemáticos"
        icon={<Route size={17} />}
        action={<ActionLink to="/circuitos">Ver circuitos</ActionLink>}
      >
        <EmblematicTracks />
      </Section>
    </div>
  );
}
