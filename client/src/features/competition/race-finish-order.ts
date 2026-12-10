import { arrayMove } from '@dnd-kit/sortable';

export function moveFinishDriver(groups: string[][], driverId: string, targetId: string) {
  const from = groups.findIndex((group) => group.includes(driverId));
  const to = groups.findIndex((group) => group.includes(targetId));
  if (from < 0 || to < 0 || from === to || groups[from]?.length !== 1) return groups;
  return arrayMove(groups, from, to);
}

export function toggleFinishTie(groups: string[][], driverId: string) {
  const index = groups.findIndex((group) => group.includes(driverId));
  const group = groups[index];
  if (!group) return groups;
  const boundary = group.indexOf(driverId);
  if (boundary > 0) {
    return [
      ...groups.slice(0, index),
      group.slice(0, boundary),
      group.slice(boundary),
      ...groups.slice(index + 1),
    ];
  }
  const previous = groups[index - 1];
  if (!previous) return groups;
  return [...groups.slice(0, index - 1), [...previous, ...group], ...groups.slice(index + 1)];
}
