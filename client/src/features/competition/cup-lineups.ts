import { driversPerTeam, teamsPerCup } from '@ring-racers/shared';
import type { CompetitionView, CupView } from '@ring-racers/shared';

export function activeLineup(view: CompetitionView, teamId: string) {
  return view.drivers.filter((driver) => driver.active && driver.teamId === teamId);
}

export function lineupNeedsReview(view: CompetitionView, cup: CupView) {
  const teamIds = [...new Set(cup.entries.map(({ teamId }) => teamId))];
  return (
    teamIds.length !== teamsPerCup ||
    teamIds.some((teamId) => {
      const saved = cup.entries.filter((entry) => entry.teamId === teamId);
      const current = activeLineup(view, teamId);
      return (
        !view.teams.some((team) => team.id === teamId && team.active) ||
        saved.length !== driversPerTeam ||
        current.length !== driversPerTeam ||
        current.some((driver) => !saved.some(({ driverId }) => driverId === driver.id))
      );
    })
  );
}
