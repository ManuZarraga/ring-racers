import type { CompetitionView, CupStatus, CupView, Ranked } from '@ring-racers/shared';

export const statusText: Record<CupStatus, string> = {
  PENDING: 'Pendiente',
  IN_PROGRESS: 'En curso',
  FINISHED: 'Finalizada',
};

export function person(view: CompetitionView, id: string) {
  return view.drivers.find((driver) => driver.id === id) ?? { id, name: 'Piloto' };
}

export function team(view: CompetitionView, id: string) {
  return view.teams.find((entry) => entry.id === id);
}

export function track(view: CompetitionView, id: string) {
  return view.tracks.find((entry) => entry.id === id);
}

export function medalCount(
  view: CompetitionView,
  id: string,
  category: 'drivers' | 'teams',
  position: number,
) {
  return view.cups.filter(
    (cup) =>
      cup.status === 'FINISHED' &&
      cup.standings[category].some(
        (row) => row.id === id && row.position === position && !row.tied,
      ),
  ).length;
}

export function competingCups(view: CompetitionView, id: string, category: 'drivers' | 'teams') {
  return view.cups.filter((cup) => cup.standings[category].some((row) => row.id === id));
}

export function podium(rows: Ranked[]) {
  return rows.filter((row) => row.position <= 3);
}

export function orderedRaces(cup: CupView) {
  return cup.rounds.flatMap((round) =>
    round.races.map((race) => ({ ...race, round: round.number })),
  );
}
