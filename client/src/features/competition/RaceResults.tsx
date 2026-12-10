import type { CompetitionView, CupView, RaceView } from '@ring-racers/shared';
import { Link } from 'react-router';
import { AssetMark } from '../../components/AssetMark';
import { DriverImage } from '../../components/DriverImage';
import { person, team } from './labels';
import styles from './Competition.module.scss';

export function RaceResults({
  race,
  cup,
  view,
}: {
  race: RaceView;
  cup: CupView;
  view: CompetitionView;
}) {
  if (!race.results.length) return <p className={styles.muted}>Resultado pendiente.</p>;
  return (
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
          {race.results.map((row, index) => {
            const tied =
              race.results[index - 1]?.position === row.position ||
              race.results[index + 1]?.position === row.position;
            const driver = person(view, row.driverId);
            const constructor = team(
              view,
              cup.entries.find((entry) => entry.driverId === row.driverId)?.teamId ?? '',
            );
            return (
              <tr key={row.driverId} className={tied ? styles.sharedRacePosition : undefined}>
                <td title={tied ? 'Posición compartida' : undefined}>
                  {row.position}
                  {tied && ' ='}
                </td>
                <td>
                  <AssetMark
                    kind="team"
                    label={constructor?.name ?? 'Escudería'}
                    src={constructor?.logoPath}
                  />
                </td>
                <td>
                  <DriverImage driver={driver} variant="ranking" alt="" />
                </td>
                <td>
                  <Link to={`/pilotos/${row.driverId}`}>{driver.name}</Link>
                </td>
                <td>{row.points}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {Boolean(race.discardedPoints) && (
        <p className={styles.muted}>Puntos descartados por empate: {race.discardedPoints}.</p>
      )}
    </div>
  );
}
