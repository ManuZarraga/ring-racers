import type { CompetitionView, Ranked, Standings } from '@ring-racers/shared';
import { ArrowRight, Shield, UserRound } from 'lucide-react';
import { Link } from 'react-router';
import { AssetMark } from '../../components/AssetMark';
import { DriverImage } from '../../components/DriverImage';
import { Section } from '../../components/Section';
import { person, team } from './labels';
import { PositionChangeIndicator } from './PositionChangeIndicator';
import { comparisonText } from './standing-cuts';
import type { StandingComparison } from './standing-cuts';
import layout from './Competition.module.scss';
import styles from './StandingsTables.module.scss';

type TableProps = {
  view: CompetitionView;
  standings: Standings;
  comparison?: StandingComparison;
  density?: 'regular' | 'dense' | 'compact';
  href?: string;
};

function Position({ row, previous }: { row: Ranked; previous?: Ranked }) {
  return (
    <span className={styles.rank}>
      <strong aria-label={row.tied ? `Posición ${row.position}, empate` : undefined}>
        {row.position}
        {row.tied && ' ='}
      </strong>
      <PositionChangeIndicator row={row} previous={previous} />
    </span>
  );
}

function FullStandingsLink({ href }: { href: string }) {
  return (
    <Link to={href} className={styles.footer}>
      Ver clasificación completa <ArrowRight size={14} aria-hidden="true" />
    </Link>
  );
}

export function DriverStandings({
  view,
  standings,
  comparison,
  density = 'regular',
  href,
}: TableProps) {
  return (
    <div className={styles.standings} data-density={density}>
      <Section title="Standings de pilotos" icon={<UserRound size={17} />}>
        {comparison && <p className={styles.comparison}>{comparisonText(comparison)}</p>}
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Pos.</th>
                <th scope="col" className={styles.teamColumn}>
                  <span>Equipo</span>
                </th>
                <th scope="col" className={styles.iconColumn}>
                  <span>Icono</span>
                </th>
                <th scope="col">Piloto</th>
                <th scope="col">Pts</th>
              </tr>
            </thead>
            <tbody>
              {standings.drivers.slice(0, density === 'compact' ? 5 : undefined).map((row) => {
                const driver = person(view, row.id);
                const constructor = team(view, row.teamId);
                const previous = comparison?.previous?.drivers.find(({ id }) => id === row.id);
                return (
                  <tr key={row.id} data-leader={row.position === 1 && !row.tied}>
                    <td>
                      <Position row={row} previous={previous} />
                    </td>
                    <td className={styles.teamColumn}>
                      <AssetMark
                        kind="team"
                        src={constructor?.logoPath}
                        label={constructor?.name ?? 'Escudería'}
                      />
                    </td>
                    <td>
                      <DriverImage driver={driver} variant="ranking" alt="" />
                    </td>
                    <td>
                      <Link className={styles.name} to={`/pilotos/${row.id}`} title={driver.name}>
                        {driver.name}
                      </Link>
                    </td>
                    <td>{row.points}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {href && <FullStandingsLink href={href} />}
      </Section>
    </div>
  );
}

export function TeamStandings({
  view,
  standings,
  comparison,
  density = 'regular',
  href,
}: TableProps) {
  return (
    <div className={styles.standings} data-density={density}>
      <Section title="Standings de constructores" icon={<Shield size={17} />}>
        {comparison && <p className={styles.comparison}>{comparisonText(comparison)}</p>}
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Pos.</th>
                <th scope="col">Escudería</th>
                <th scope="col">Pts</th>
              </tr>
            </thead>
            <tbody>
              {standings.teams.slice(0, density === 'compact' ? 5 : undefined).map((row) => {
                const constructor = team(view, row.id);
                const previous = comparison?.previous?.teams.find(({ id }) => id === row.id);
                return (
                  <tr key={row.id} data-leader={row.position === 1 && !row.tied}>
                    <td>
                      <Position row={row} previous={previous} />
                    </td>
                    <td>
                      <Link
                        className={styles.team}
                        to={`/escuderias/${row.id}`}
                        title={constructor?.name}
                      >
                        <AssetMark
                          kind="team"
                          src={constructor?.logoPath}
                          label={constructor?.name ?? 'Escudería'}
                        />
                        <span>{constructor?.name}</span>
                      </Link>
                    </td>
                    <td>{row.points}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {href && <FullStandingsLink href={href} />}
      </Section>
    </div>
  );
}

export function StandingsTables(props: TableProps) {
  return (
    <div className={layout.columns}>
      <DriverStandings {...props} />
      <TeamStandings {...props} />
    </div>
  );
}
