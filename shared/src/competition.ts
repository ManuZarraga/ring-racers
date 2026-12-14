import { z } from 'zod';
import type { Driver } from './index.js';
import type { AwardOrigin, CircuitSetting } from './emblematic.js';

export const cupStatus = z.enum(['PENDING', 'IN_PROGRESS', 'FINISHED']);
export const roundsPerCup = 5;
export const teamsPerCup = 7;
export const driversPerTeam = 2;
export const driversPerCup = teamsPerCup * driversPerTeam;
export const catalogKind = z.enum(['drivers', 'teams', 'game-cups', 'tracks']);
const id = z.string().min(1);
const name = z.string().trim().min(1).max(100);
const imagePath = z
  .string()
  .regex(/^\/assets\/[\w./%-]+$/)
  .nullable();

export const lineupInput = z.object({ teamId: id.nullable() });
export const catalogInput = z.object({
  id: id.optional(),
  name,
  imagePath,
  rankingIconPath: imagePath.optional(),
  minimapIconPath: imagePath.optional(),
  active: z.boolean().optional(),
});
export const calendarInput = z.object({
  rounds: z.array(z.strictObject({ gameCupId: id })).length(roundsPerCup),
});
export const cupInput = calendarInput.extend({
  name,
  teams: z
    .array(z.object({ teamId: id, driverIds: z.array(id).length(driversPerTeam) }))
    .length(teamsPerCup),
});
export const resultInput = z
  .union([
    z.strictObject({
      finishGroups: z.array(z.array(id).min(1).max(driversPerCup)).min(1).max(driversPerCup),
    }),
    z.strictObject({ driverIds: z.array(id).length(driversPerCup) }),
  ])
  .transform((input) =>
    'finishGroups' in input ? input.finishGroups : input.driverIds.map((driverId) => [driverId]),
  )
  .refine((groups) => {
    const drivers = groups.flat();
    return drivers.length === driversPerCup && new Set(drivers).size === driversPerCup;
  }, 'Ordená a los catorce pilotos inscritos una sola vez.');
export const finishInput = z.object({ confirmTies: z.boolean() });
export const deleteCupInput = z.object({
  name: z.string().min(1).max(100),
  confirmFinished: z.boolean().optional(),
});

export type CupInput = z.infer<typeof cupInput>;
export type CatalogInput = z.infer<typeof catalogInput>;
export type CatalogKind = z.infer<typeof catalogKind>;
export type CupStatus = z.infer<typeof cupStatus>;
export type DeleteCupInput = z.infer<typeof deleteCupInput>;

export type CatalogDriver = Driver & { active: boolean; teamId: string | null };
export type CatalogTeam = { id: string; name: string; logoPath: string | null; active: boolean };
export type CatalogTrack = {
  id: string;
  name: string;
  imagePath: string | null;
  mapId: string | null;
  isEmblematic: boolean;
};
export type GameCup = {
  id: string;
  name: string;
  imagePath: string | null;
  headerPath: string | null;
  trackIds: string[];
};
export type CalendarState = 'READY' | 'OUTDATED' | 'UNAVAILABLE';
export type Ranked = { id: string; points: number; position: number; tied: boolean };
export type DriverStanding = Ranked & { teamId: string };
export type Standings = { drivers: DriverStanding[]; teams: Ranked[] };
export type StandingCut = Standings & { round: number; race: number | null; partial?: boolean };
export type RaceResult = {
  driverId: string;
  finishOrder: number;
  position: number;
  points: number;
};
export type RaceView = {
  id: string;
  number: number;
  trackId: string;
  results: RaceResult[];
  discardedPoints?: number;
};
export type Winner = { number: number; driverId: string; teamId: string; trackId: string | null };
export type RoundView = {
  number: number;
  name: string;
  gameCupId: string | null;
  races: RaceView[];
  winners: Winner[];
  scores: { driverId: string; points: number }[];
  completed: boolean;
};

export type CompetitionAward = {
  id: string;
  driverId: string;
  trackId: string;
  cupId: string | null;
  raceId?: string | null;
  teamId?: string | null;
  origin?: AwardOrigin;
};

export type CupView = {
  id: string;
  number: number;
  name: string;
  status: CupStatus;
  archive: boolean;
  calendarState?: CalendarState;
  entries: { driverId: string; teamId: string }[];
  rounds: RoundView[];
  standings: Standings;
  cuts: StandingCut[];
  points: number[];
  stats: {
    driverWins: Record<string, number>;
    driverRacePodiums: Record<string, number>;
    teamWins: Record<string, number>;
    doubles: Record<string, number>;
    completedRaces: number;
    totalRaces: number;
  };
};

export type CompetitionView = {
  raceTiesEnabled?: boolean;
  emblematicAdminEnabled?: boolean;
  emblematicTracks?: CircuitSetting[];
  drivers: CatalogDriver[];
  teams: CatalogTeam[];
  tracks: CatalogTrack[];
  gameCups: GameCup[];
  cups: CupView[];
  awards: CompetitionAward[];
  nextCup: { number: number; gameCupIds: string[] };
};
