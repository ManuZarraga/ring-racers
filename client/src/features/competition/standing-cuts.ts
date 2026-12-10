import type { CupView, StandingCut } from '@ring-racers/shared';

export type StandingComparison = { kind: 'race' | 'round'; previous?: StandingCut };

export function standingCutKey(cut: StandingCut) {
  return cut.race === null ? `r${cut.round}` : `r${cut.round}c${cut.race}`;
}

export function standingComparison(cup: CupView, cut?: StandingCut): StandingComparison {
  if (cut?.race === null || (!cut && cup.status === 'FINISHED')) {
    const round = cut?.round ?? cup.rounds.at(-1)?.number ?? 1;
    return {
      kind: 'round',
      previous: cup.cuts.find((item) => item.round === round - 1 && item.race === null),
    };
  }
  const races = cup.cuts.filter(({ race }) => race !== null);
  const index = cut
    ? races.findIndex((item) => item.round === cut.round && item.race === cut.race)
    : races.length - 1;
  return { kind: 'race', previous: index > 0 ? races[index - 1] : undefined };
}

export function comparisonText({ kind, previous }: StandingComparison) {
  if (!previous) return kind === 'round' ? 'Sin ronda anterior' : 'Sin carrera anterior';
  return kind === 'round'
    ? `vs. ronda anterior · Ronda ${previous.round}${previous.partial ? ' (parcial)' : ''}`
    : `vs. carrera anterior · R${previous.round} C${previous.race}`;
}
