import type { CompetitionView, Standings } from '@ring-racers/shared';
import { Link } from 'react-router';
import { AssetMark } from '../../components/AssetMark';
import { DriverImage } from '../../components/DriverImage';
import { Section } from '../../components/Section';
import { person, team } from './labels';
import styles from './Competition.module.scss';

export function StandingsTables({
  view,
  standings,
  previous,
}: {
  view: CompetitionView;
  standings: Standings;
  previous?: Standings;
}) {
  return (
    <div className={styles.columns}>
      <Section title="Pilotos">
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Pos.</th>
                <th>Escudería</th>
                <th>Icono</th>
                <th>Piloto</th>
                <th>Puntos</th>
              </tr>
            </thead>
            <tbody>
              {standings.drivers.map((row) => {
                const driver = person(view, row.id);
                const constructor = team(view, row.teamId);
                const before = previous?.drivers.find(({ id }) => id === row.id);
                const delta = before ? before.position - row.position : 0;
                return (
                  <tr key={row.id}>
                    <td className={styles.position} title={row.tied ? 'Empate' : undefined}>
                      {row.position}
                      {row.tied ? ' =' : ''}{' '}
                      {delta ? (
                        <small aria-label={`${delta} puestos`}>
                          {delta > 0 ? '+' : ''}
                          {delta}
                        </small>
                      ) : null}
                    </td>
                    <td>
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
                      <Link to={`/pilotos/${row.id}`}>{driver.name}</Link>
                    </td>
                    <td>{row.points}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>
      <Section title="Constructores">
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Pos.</th>
                <th>Escudería</th>
                <th>Puntos</th>
              </tr>
            </thead>
            <tbody>
              {standings.teams.map((row) => {
                const constructor = team(view, row.id);
                return (
                  <tr key={row.id}>
                    <td className={styles.position} title={row.tied ? 'Empate' : undefined}>
                      {row.position}
                      {row.tied ? ' =' : ''}
                    </td>
                    <td>
                      <Link className={styles.compact} to={`/escuderias/${row.id}`}>
                        <AssetMark
                          kind="team"
                          src={constructor?.logoPath}
                          label={constructor?.name ?? 'Escudería'}
                        />
                        {constructor?.name}
                      </Link>
                    </td>
                    <td>{row.points}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
