import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import type { CompetitionView } from '@ring-racers/shared';

export async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, options);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error?.message ?? 'No se pudo completar la solicitud.');
  }
  return response.json();
}

export const competitionQuery = queryOptions({
  queryKey: ['competition'],
  queryFn: ({ signal }) => request<CompetitionView>('/competition', { signal }),
});

type Command = { path: string; method: 'POST' | 'PUT' | 'DELETE'; body?: unknown };

export function useCompetitionCommand(onSaved?: () => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ path, method, body }: Command) =>
      request<{ id: string; number?: number }>(path, {
        method,
        headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    onSuccess: () => {
      onSaved?.();
      return Promise.all(
        ['competition', 'dashboard', 'drivers', 'tracks'].map((key) =>
          client.invalidateQueries({ queryKey: [key] }),
        ),
      );
    },
  });
}
