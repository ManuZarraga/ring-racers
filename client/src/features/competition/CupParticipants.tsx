import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { CompetitionView, CupView } from '@ring-racers/shared';
import { Link } from 'react-router';
import { AssetMark } from '../../components/AssetMark';
import { DriverImage } from '../../components/DriverImage';
import { Section } from '../../components/Section';
import { person, team } from './labels';
import styles from './CupParticipants.module.scss';

function ParticipantMark({
  to,
  name,
  children,
}: {
  to: string;
  name: string;
  children: ReactNode;
}) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const tooltipOpen = hovered || focused;

  useEffect(() => {
    if (!tooltipOpen) return;
    function dismiss(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setHovered(false);
        setFocused(false);
      }
    }

    window.addEventListener('keydown', dismiss);
    return () => window.removeEventListener('keydown', dismiss);
  }, [tooltipOpen]);

  return (
    <span
      className={styles.mark}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <Link
        to={to}
        aria-label={name}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        <span aria-hidden="true">{children}</span>
      </Link>
      {tooltipOpen && (
        <span className={styles.tooltip} role="tooltip">
          {name}
        </span>
      )}
    </span>
  );
}

export function CupParticipants({ cup, view }: { cup: CupView; view: CompetitionView }) {
  const lineups = new Map<string, string[]>();
  for (const { teamId, driverId } of cup.entries) {
    const drivers = lineups.get(teamId);
    if (drivers) drivers.push(driverId);
    else lineups.set(teamId, [driverId]);
  }

  const teamCount = `${lineups.size} ${lineups.size === 1 ? 'escudería' : 'escuderías'}`;
  const driverCount = `${cup.entries.length} ${cup.entries.length === 1 ? 'piloto' : 'pilotos'}`;
  return (
    <Section title={`Participantes · ${teamCount} · ${driverCount}`}>
      {lineups.size ? (
        <ul className={styles.grid}>
          {Array.from(lineups, ([teamId, drivers]) => {
            const constructor = team(view, teamId);
            const name = constructor?.name ?? 'Escudería';
            return (
              <li className={styles.lineup} key={teamId}>
                <ParticipantMark to={`/escuderias/${teamId}`} name={name}>
                  <AssetMark kind="team" src={constructor?.logoPath} label={name} />
                </ParticipantMark>
                <div className={styles.drivers}>
                  {drivers.map((driverId) => {
                    const driver = person(view, driverId);
                    return (
                      <ParticipantMark
                        key={driverId}
                        to={`/pilotos/${driverId}`}
                        name={driver.name}
                      >
                        <DriverImage
                          driver={driver}
                          variant="minimap"
                          alt=""
                          fallbackToOtherVariants={false}
                        />
                      </ParticipantMark>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className={styles.empty}>Todavía no hay participantes inscritos.</p>
      )}
    </Section>
  );
}
