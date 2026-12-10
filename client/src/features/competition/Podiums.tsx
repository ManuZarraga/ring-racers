import type { CompetitionView, CupView } from '@ring-racers/shared';
import { Link } from 'react-router';
import { AssetMark } from '../../components/AssetMark';
import { DriverImage } from '../../components/DriverImage';
import { Section } from '../../components/Section';
import { person, podium, team } from './labels';
import styles from './Competition.module.scss';

export function Podiums({
  view,
  cup,
  leadersOnly = false,
}: {
  view: CompetitionView;
  cup: CupView;
  leadersOnly?: boolean;
}) {
  const cutoff = leadersOnly ? 1 : 3;
  return (
    <div className={styles.columns}>
      <Section title={leadersOnly ? 'Pilotos líderes' : 'Podio de pilotos'}>
        <ol className={styles.medals}>
          {podium(cup.standings.drivers)
            .filter((row) => row.position <= cutoff)
            .map((row) => {
              const driver = person(view, row.id);
              return (
                <li key={row.id}>
                  <span className={styles.position}>
                    {row.position}
                    {row.tied && ' ='}
                  </span>
                  <DriverImage driver={driver} variant="portrait" alt="" />
                  <Link className={styles.titleLink} to={`/pilotos/${row.id}`}>
                    {driver.name}
                  </Link>
                  <strong>{row.points} pts</strong>
                </li>
              );
            })}
        </ol>
      </Section>
      <Section title={leadersOnly ? 'Constructores líderes' : 'Podio de constructores'}>
        <ol className={styles.medals}>
          {podium(cup.standings.teams)
            .filter((row) => row.position <= cutoff)
            .map((row) => {
              const constructor = team(view, row.id);
              return (
                <li key={row.id}>
                  <span className={styles.position}>
                    {row.position}
                    {row.tied && ' ='}
                  </span>
                  <AssetMark
                    kind="team"
                    src={constructor?.logoPath}
                    label={constructor?.name ?? 'Escudería'}
                  />
                  <Link className={styles.titleLink} to={`/escuderias/${row.id}`}>
                    {constructor?.name}
                  </Link>
                  {row.position === 1 && !row.tied && cup.status === 'FINISHED' && (
                    <AssetMark
                      kind="trophy"
                      src="/assets/trophies/team-trophie.png"
                      label="Trofeo de constructores"
                    />
                  )}
                  <strong>{row.points} pts</strong>
                </li>
              );
            })}
        </ol>
      </Section>
    </div>
  );
}
