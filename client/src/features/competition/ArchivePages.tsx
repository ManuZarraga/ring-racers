import type { CompetitionView } from '@ring-racers/shared';
import { Link } from 'react-router';
import { AssetMark } from '../../components/AssetMark';
import { DriverImage } from '../../components/DriverImage';
import { Section } from '../../components/Section';
import { CircuitAwards } from '../tracks/CircuitCards';
import { SectionPage } from '../../pages/SectionPage';
import { CompetitionData } from './CompetitionData';
import { medalCount } from './labels';
import { Podiums } from './Podiums';
import styles from './Competition.module.scss';

export function HistoryPage() {
  return (
    <SectionPage title="Historia">
      <CompetitionData>
        {(view) => (
          <div className={styles.stack}>
            {view.cups
              .filter((cup) => cup.status === 'FINISHED')
              .map((cup) => (
                <article className={styles.stack} key={cup.id}>
                  <h2 className={styles.cardTitle}>
                    <Link className={styles.titleLink} to={`/copas/${cup.number}`}>
                      {cup.name}
                    </Link>
                  </h2>
                  <Podiums view={view} cup={cup} />
                </article>
              ))}
            <h2 className={styles.cardTitle}>Circuitos emblemáticos</h2>
            <CircuitAwards view={view} />
          </div>
        )}
      </CompetitionData>
    </SectionPage>
  );
}

function MedalsTable({ view, category }: { view: CompetitionView; category: 'drivers' | 'teams' }) {
  const rows = view[category]
    .map((entry) => ({
      entry,
      titles: medalCount(view, entry.id, category, 1),
      seconds: medalCount(view, entry.id, category, 2),
      thirds: medalCount(view, entry.id, category, 3),
    }))
    .filter((row) => row.titles || row.seconds || row.thirds)
    .sort(
      (a, b) =>
        b.titles - a.titles ||
        b.seconds - a.seconds ||
        b.thirds - a.thirds ||
        a.entry.name.localeCompare(b.entry.name),
    );
  return (
    <Section
      title={category === 'drivers' ? 'Pilotos' : 'Constructores'}
      action={
        category === 'teams' && (
          <AssetMark
            kind="trophy"
            src="/assets/trophies/team-trophie.png"
            label="Trofeo de constructores"
          />
        )
      }
    >
      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Participante</th>
              <th>Títulos</th>
              <th>Segundos</th>
              <th>Terceros</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ entry, titles, seconds, thirds }) => (
              <tr key={entry.id}>
                <td>
                  <Link
                    className={styles.compact}
                    to={`/${category === 'drivers' ? 'pilotos' : 'escuderias'}/${entry.id}`}
                  >
                    {'logoPath' in entry ? (
                      <AssetMark kind="team" src={entry.logoPath} label={entry.name} />
                    ) : (
                      <DriverImage driver={entry} variant="portrait" alt="" />
                    )}
                    {entry.name}
                  </Link>
                </td>
                <td>{titles}</td>
                <td>{seconds}</td>
                <td>{thirds}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

export function AwardsPage() {
  return (
    <SectionPage title="Palmarés">
      <CompetitionData>
        {(view) => (
          <div className={styles.stack}>
            <p className={styles.muted}>
              Los títulos y puestos de podio se adjudican cuando la posición es individual. Los
              empates se conservan en la clasificación de cada Copa.
            </p>
            <div className={styles.columns}>
              <MedalsTable view={view} category="drivers" />
              <MedalsTable view={view} category="teams" />
            </div>
            <h2 className={styles.cardTitle}>Galardones emblemáticos</h2>
            <CircuitAwards view={view} />
          </div>
        )}
      </CompetitionData>
    </SectionPage>
  );
}
