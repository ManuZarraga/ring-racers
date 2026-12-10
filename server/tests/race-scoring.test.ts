import { groupFinishOrder, scoreRace } from '@ring-racers/shared';
import { describe, expect, it } from 'vitest';

const scale = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
const order = Array.from({ length: 14 }, (_, index) => `driver-${index + 1}`);

describe('Puntuación de posiciones compartidas', () => {
  it('distribuye 101 puntos y mantiene el orden en una carrera sin empates', () => {
    const groups = order.map((driver) => [driver]);
    const scored = scoreRace(groups, scale);
    expect(scored).toMatchObject({
      distributedPoints: 101,
      availablePoints: 101,
      discardedPoints: 0,
    });
    expect(
      scored.results.map(({ position, finishOrder }) => position === finishOrder).every(Boolean),
    ).toBe(true);
    expect(groupFinishOrder(scored.results)).toEqual(groups);
  });

  it.each([
    [1, 2, 21, 1],
    [2, 2, 16, 1],
    [3, 2, 13, 1],
    [4, 2, 11, 0],
    [5, 2, 9, 0],
    [6, 2, 7, 0],
    [7, 2, 5, 0],
    [8, 2, 3, 0],
    [9, 2, 1, 1],
    [10, 2, 0, 1],
    [11, 2, 0, 0],
    [1, 3, 19, 1],
    [5, 3, 8, 0],
    [1, 4, 17, 2],
    [1, 14, 7, 3],
  ])(
    'desde P%i con %i pilotos, asigna %i puntos y descarta %i',
    (position, size, points, discarded) => {
      const groups = [
        ...order.slice(0, position - 1).map((id) => [id]),
        order.slice(position - 1, position - 1 + size),
        ...order.slice(position - 1 + size).map((id) => [id]),
      ];
      const scored = scoreRace(groups, scale);
      expect(
        scored.results
          .slice(position - 1, position - 1 + size)
          .map((row) => [row.position, row.points]),
      ).toEqual(Array.from({ length: size }, () => [position, points]));
      if (position + size <= order.length)
        expect(scored.results[position - 1 + size]?.position).toBe(position + size);
      expect(scored.results.map(({ driverId }) => driverId)).toEqual(order);
      expect(scored.results.every((row) => Number.isInteger(row.points))).toBe(true);
      expect(scored).toMatchObject({
        distributedPoints: 101 - discarded,
        discardedPoints: discarded,
      });
      expect(groupFinishOrder(scored.results)).toEqual(groups);
    },
  );

  it('aplica los descartes de tres grupos independientes', () => {
    const groups = [
      order.slice(0, 2),
      order.slice(2, 4),
      ...order.slice(4, 8).map((id) => [id]),
      order.slice(8, 10),
      ...order.slice(10).map((id) => [id]),
    ];
    const scored = scoreRace(groups, scale);
    expect(scored.results.map(({ position }) => position)).toEqual([
      1, 1, 3, 3, 5, 6, 7, 8, 9, 9, 11, 12, 13, 14,
    ]);
    expect(scored).toMatchObject({
      availablePoints: 101,
      distributedPoints: 98,
      discardedPoints: 3,
    });
  });
});
