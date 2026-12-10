import { Route } from 'lucide-react';
import { ActionLink } from '../components/ActionLink';
import { Section } from '../components/Section';
import { CompetitionOverview } from '../features/competition/CompetitionOverview';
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

      <CompetitionOverview />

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
