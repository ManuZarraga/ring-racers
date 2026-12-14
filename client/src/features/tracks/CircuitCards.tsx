import type { CompetitionAward, CompetitionView } from '@ring-racers/shared';
import { Route } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import { DriverImage } from '../../components/DriverImage';
import { Section } from '../../components/Section';
import { SectionPage } from '../../pages/SectionPage';
import { CompetitionData } from '../competition/CompetitionData';
import { person } from '../competition/labels';
import styles from './CircuitCards.module.scss';

export function CircuitImage({ src }: { src: string | null }) {
  return (
    <div className={styles.image}>
      {src ? (
        <img src={src} alt="" loading="lazy" data-original={src.startsWith('/assets/')} />
      ) : (
        <Route size={30} aria-hidden="true" />
      )}
    </div>
  );
}

export function awardTeam(view: CompetitionView, award: CompetitionAward) {
  const id =
    award.teamId ??
    view.cups
      .find((cup) => cup.id === award.cupId)
      ?.entries.find((entry) => entry.driverId === award.driverId)?.teamId;
  return view.teams.find((team) => team.id === id);
}

function WinnerRows({
  view,
  awards,
  compact,
}: {
  view: CompetitionView;
  awards: CompetitionAward[];
  compact: boolean;
}) {
  return (
    <ul className={styles.winners}>
      {awards.map((award) => {
        const driver = person(view, award.driverId);
        const cup = view.cups.find(({ id }) => id === award.cupId);
        const team = awardTeam(view, award);
        return (
          <li key={award.id}>
            <DriverImage driver={driver} variant={compact ? 'ranking' : 'portrait'} alt="" />
            <div>
              <Link to={`/pilotos/${driver.id}`}>{driver.name}</Link>
              <div className={styles.context}>
                {cup ? <Link to={`/copas/${cup.number}`}>{cup.name}</Link> : 'Copa sin identificar'}
                {team && (
                  <>
                    {' '}
                    · <Link to={`/escuderias/${team.id}`}>{team.name}</Link>
                  </>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function CircuitAwards({
  view,
  driverId,
  teamId,
  catalog = false,
}: {
  view: CompetitionView;
  driverId?: string;
  teamId?: string;
  catalog?: boolean;
}) {
  const { hash } = useLocation();
  useEffect(() => {
    if (catalog && hash.startsWith('#circuito-')) {
      document.getElementById(hash.slice(1))?.scrollIntoView?.();
    }
  }, [catalog, hash, view.emblematicTracks]);
  const cupOrder = new Map(view.cups.map(({ id, number }) => [id, number]));
  const awards = view.awards.filter(
    (award) =>
      (!driverId || award.driverId === driverId) &&
      (!teamId || awardTeam(view, award)?.id === teamId),
  );
  const settings =
    view.emblematicTracks ??
    view.tracks.filter((track) => track.isEmblematic).map((track) => ({ ...track, active: true }));
  const tracks = catalog
    ? settings
    : settings.filter((track) => awards.some((award) => award.trackId === track.id));
  if (!tracks.length)
    return (
      <p className={styles.empty}>
        {catalog ? 'Sin circuitos emblemáticos registrados.' : 'Sin galardones registrados.'}
      </p>
    );
  return (
    <div className={catalog ? styles.grid : styles.history}>
      {tracks.map((track) => {
        const winners = awards
          .filter(({ trackId }) => trackId === track.id)
          .sort(
            (left, right) =>
              (cupOrder.get(right.cupId ?? '') ?? 0) - (cupOrder.get(left.cupId ?? '') ?? 0),
          );
        return (
          <article
            className={styles.card}
            key={track.id}
            id={catalog ? `circuito-${track.id}` : undefined}
          >
            <CircuitImage src={track.imagePath} />
            <header className={styles.heading}>
              <h3>{track.name}</h3>
              <p>
                {winners.length === 1 ? '1 galardón' : `${winners.length} galardones`}
                {!track.active && ' · Retirado'}
              </p>
            </header>
            {winners.length ? (
              <WinnerRows view={view} awards={winners.slice(0, 3)} compact={catalog} />
            ) : (
              <p className={styles.empty}>Sin ganadores registrados</p>
            )}
            {winners.length > 3 && (
              <details className={styles.more}>
                <summary>Ver {winners.length - 3} más</summary>
                <WinnerRows view={view} awards={winners.slice(3)} compact={catalog} />
              </details>
            )}
          </article>
        );
      })}
    </div>
  );
}

export function CircuitsPage() {
  return (
    <SectionPage title="Circuitos">
      <Section title="Circuitos emblemáticos" icon={<Route size={17} />}>
        <CompetitionData>{(view) => <CircuitAwards view={view} catalog />}</CompetitionData>
      </Section>
    </SectionPage>
  );
}
