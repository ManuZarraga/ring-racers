import { z } from 'zod';
export * from './emblematic.js';
export * from './competition.js';
export * from './race-scoring.js';

export const healthSchema = z.object({ status: z.literal('ok') });

export const dashboardSchema = z.object({
  activeCup: z
    .object({
      number: z.number().int().positive(),
      name: z.string(),
    })
    .nullable(),
});

export const emblematicTracksSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    imagePath: z.string().nullable(),
  }),
);

export type EmblematicTrack = z.infer<typeof emblematicTracksSchema>[number];

export const driversSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    iconPath: z.string().nullable(),
    portraitPath: z.string().nullable(),
    rankingIconPath: z.string().nullable(),
    minimapIconPath: z.string().nullable(),
  }),
);

export type Driver = z.infer<typeof driversSchema>[number];
