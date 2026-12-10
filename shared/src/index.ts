import { z } from 'zod';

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
