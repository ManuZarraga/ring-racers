import type { RaceResult } from './competition.js';

export function pointsByPlace(positions: ReadonlyArray<{ position: number; points: number }>) {
  const scale = new Map(positions.map(({ position, points }) => [position, points]));
  return Array.from(
    { length: Math.max(0, ...scale.keys()) },
    (_, index) => scale.get(index + 1) ?? 0,
  );
}

export function groupFinishOrder(
  results: ReadonlyArray<Pick<RaceResult, 'driverId' | 'position'>>,
) {
  const groups: string[][] = [];
  results.forEach(({ driverId, position }, index) => {
    if (index && results[index - 1]?.position === position) groups.at(-1)?.push(driverId);
    else groups.push([driverId]);
  });
  return groups;
}

export function scoreRace(finishGroups: readonly (readonly string[])[], scale: readonly number[]) {
  let occupied = 0;
  const groups = finishGroups.map((driverIds) => {
    const position = occupied + 1;
    occupied += driverIds.length;
    const availablePoints = scale
      .slice(position - 1, occupied)
      .reduce((sum, points) => sum + points, 0);
    const points = Math.floor(availablePoints / driverIds.length);
    const discardedPoints = availablePoints - points * driverIds.length;
    return { driverIds, position, points, availablePoints, discardedPoints };
  });
  const results: RaceResult[] = groups.flatMap(({ driverIds, position, points }) =>
    driverIds.map((driverId, index) => ({
      driverId,
      finishOrder: position + index,
      position,
      points,
    })),
  );
  return {
    groups,
    results,
    availablePoints: scale.slice(0, occupied).reduce((sum, points) => sum + points, 0),
    distributedPoints: results.reduce((sum, result) => sum + result.points, 0),
    discardedPoints: groups.reduce((sum, group) => sum + group.discardedPoints, 0),
  };
}
