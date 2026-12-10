import type { CatalogDriver, CatalogTeam } from '@ring-racers/shared';
import { AssetMark } from '../../components/AssetMark';
import { DriverImage } from '../../components/DriverImage';
import styles from './CupSetup.module.scss';

export function TeamSelectionCard({
  team,
  roster,
  selected,
  unavailable,
  onChange,
}: {
  team: CatalogTeam;
  roster: CatalogDriver[];
  selected: boolean;
  unavailable?: string;
  onChange: (selected: boolean) => void;
}) {
  const help = unavailable ? `team-selection-${team.id}` : undefined;
  const active = roster.filter((driver) => driver.active);
  const displayRoster = active.length === 2 ? active : roster;
  return (
    <label
      className={styles.team}
      data-selected={selected}
      data-disabled={!selected && Boolean(unavailable)}
    >
      <span className={styles.teamHeader}>
        <AssetMark kind="team" src={team.logoPath} label={team.name} />
        <strong>{team.name}</strong>
        <input
          type="checkbox"
          aria-label={team.name}
          aria-describedby={help}
          checked={selected}
          disabled={!selected && Boolean(unavailable)}
          onChange={(event) => onChange(event.target.checked)}
        />
      </span>
      <span className={styles.roster} role="list" aria-label="Alineación vigente">
        {displayRoster.map((driver) => (
          <span key={driver.id} role="listitem">
            <DriverImage driver={driver} variant="minimap" alt="" />
            <span>
              {driver.name}
              {!driver.active && ' · Inactivo'}
            </span>
          </span>
        ))}
      </span>
      {unavailable && (
        <span id={help} className={styles.help}>
          {unavailable}
        </span>
      )}
    </label>
  );
}
