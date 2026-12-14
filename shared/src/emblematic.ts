import { z } from 'zod';
import type { CompetitionAward } from './competition.js';

export const trackImageLimit = 10 * 1024 * 1024;
const id = z.string().min(1).max(160);
const note = z.string().trim().min(3).max(1000);

export const emblematicTrackInput = z.strictObject({
  displayName: z.string().trim().min(1).max(100),
  active: z.boolean(),
  sortOrder: z.number().int().min(0).max(9999),
  recover: z.boolean(),
  image: z
    .strictObject({
      filename: z.string().min(1).max(255),
      base64: z
        .string()
        .min(4)
        .max(Math.ceil(trackImageLimit / 3) * 4),
    })
    .optional(),
});

export const awardInput = z.strictObject({
  driverId: id,
  cupId: id.nullable(),
  raceId: id.nullable(),
  note,
  acknowledgeMismatch: z.boolean(),
});
export const awardNoteInput = z.strictObject({ note });

export type EmblematicTrackInput = z.infer<typeof emblematicTrackInput>;
export type AwardInput = z.infer<typeof awardInput>;
export type AwardOrigin = 'AUTOMATIC' | 'MANUAL' | 'HISTORICAL' | 'CORRECTION';

export type CircuitSetting = {
  id: string;
  name: string;
  imagePath: string | null;
  active: boolean;
  sortOrder: number;
};

export type ManagedAward = CompetitionAward & {
  teamId: string | null;
  raceId: string | null;
  origin: AwardOrigin;
  voided: boolean;
  note: string | null;
  canRestore: boolean;
};

export type RecoverableWinner = {
  raceId: string;
  cupId: string;
  roundNumber: number;
  raceNumber: number;
  driverId: string;
  teamId: string;
  willAdd: boolean;
};

export type AwardManagement = {
  awards: ManagedAward[];
  history: {
    id: string;
    awardId: string;
    action: string;
    note: string;
    createdAt: string;
    before: Pick<ManagedAward, 'driverId' | 'teamId' | 'cupId' | 'raceId' | 'voided'> | null;
    after: Pick<ManagedAward, 'driverId' | 'teamId' | 'cupId' | 'raceId' | 'voided'> | null;
  }[];
};
