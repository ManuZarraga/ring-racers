import type { Ranked } from '@ring-racers/shared';

export function rankByPoints<T extends { id: string; points: number }>(
  rows: T[],
  nameOf: (id: string) => string = (id) => id,
): (T & Ranked)[] {
  const sorted = [...rows].sort(
    (first, second) =>
      second.points - first.points ||
      nameOf(first.id).localeCompare(nameOf(second.id), 'es') ||
      first.id.localeCompare(second.id),
  );
  let position = 1;
  return sorted.map((row, index) => {
    const previous = sorted[index - 1];
    const next = sorted[index + 1];
    if (row.points !== previous?.points) position = index + 1;
    return {
      ...row,
      position,
      tied: row.points === previous?.points || row.points === next?.points,
    };
  });
}

export function hasPodiumTie(rows: Ranked[]) {
  return rows.some((row) => row.position <= 3 && row.tied);
}
