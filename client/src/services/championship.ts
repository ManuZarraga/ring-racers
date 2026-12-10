import { queryOptions } from '@tanstack/react-query';
import {
  dashboardSchema,
  driversSchema,
  emblematicTracksSchema,
  healthSchema,
} from '@ring-racers/shared';

async function getJson(path: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(`/api${path}`, { signal });
  if (!response.ok) {
    throw new Error(`La API respondió con el estado ${response.status}.`);
  }
  return response.json();
}

export const healthQuery = queryOptions({
  queryKey: ['health'],
  queryFn: async ({ signal }) => healthSchema.parse(await getJson('/health', signal)),
  retry: false,
  refetchInterval: 30_000,
});

export const dashboardQuery = queryOptions({
  queryKey: ['dashboard'],
  queryFn: async ({ signal }) => dashboardSchema.parse(await getJson('/dashboard', signal)),
});

export const emblematicTracksQuery = queryOptions({
  queryKey: ['tracks', 'emblematic'],
  queryFn: async ({ signal }) =>
    emblematicTracksSchema.parse(await getJson('/tracks/emblematic', signal)),
});

export const driversQuery = queryOptions({
  queryKey: ['drivers'],
  queryFn: async ({ signal }) => driversSchema.parse(await getJson('/drivers', signal)),
});
