import type { AwardManagement, ManagedAward } from '@ring-racers/shared';
import type { Prisma } from '../../generated/prisma/client.js';
import { automaticAwardId } from './automatic-awards.js';

export const awardSlot = (raceId: string, driverId: string) => automaticAwardId(raceId, driverId);

type AwardFields = Pick<
  ManagedAward,
  'id' | 'trackId' | 'driverId' | 'teamId' | 'cupId' | 'raceId' | 'origin'
>;

function baseAward(award: AwardFields): ManagedAward {
  return { ...award, voided: false, note: null, canRestore: false };
}

export async function readAwardState(db: Prisma.TransactionClient, trackId?: string) {
  const [victories, history, edits, entries] = await Promise.all([
    db.$queryRaw<Omit<AwardFields, 'id' | 'origin'>[]>`
      SELECT victory."raceId", victory."driverId", victory."teamId", race."trackId", race."cupId"
      FROM "CircuitVictory" victory
      JOIN "Race" race ON race."id" = victory."raceId"
      JOIN "Cup" cup ON cup."id" = race."cupId"
      JOIN "Result" result ON result."raceId" = victory."raceId" AND result."driverId" = victory."driverId"
      WHERE (${trackId ?? null} IS NULL OR race."trackId" = ${trackId ?? null})
      ORDER BY cup."number" DESC, race."roundNumber", race."number", result."finishOrder"
    `,
    db.historicalAward.findMany({
      where: {
        driverId: { not: null },
        awardType: { track: trackId ? { id: trackId } : { isNot: null } },
      },
      select: {
        id: true,
        driverId: true,
        teamId: true,
        cupId: true,
        awardType: { select: { track: { select: { id: true } } } },
      },
    }),
    db.circuitAwardOverride.findMany({ where: { trackId } }),
    db.cupEntry.findMany({ select: { cupId: true, driverId: true, teamId: true } }),
  ]);
  const teams = new Map(entries.map((entry) => [`${entry.cupId}:${entry.driverId}`, entry.teamId]));
  const base = new Map<string, ManagedAward>();
  for (const { raceId, driverId, teamId, trackId, cupId } of victories) {
    if (!raceId) continue;
    const id = automaticAwardId(raceId, driverId);
    base.set(id, baseAward({ id, raceId, driverId, teamId, trackId, cupId, origin: 'AUTOMATIC' }));
  }
  for (const { id, driverId, cupId, awardType, teamId } of history) {
    if (!driverId || !awardType.track) continue;
    base.set(
      id,
      baseAward({
        id,
        driverId,
        cupId,
        trackId: awardType.track.id,
        raceId: null,
        origin: 'HISTORICAL',
        teamId: teamId ?? teams.get(`${cupId}:${driverId}`) ?? null,
      }),
    );
  }
  const all = new Map(base);
  for (const { original, ...edit } of edits) {
    all.set(edit.id, {
      ...edit,
      origin: edit.origin === 'MANUAL' ? 'MANUAL' : 'CORRECTION',
      canRestore: base.has(edit.id) || (edit.voided && !original),
    });
  }
  const occupied = new Set(
    edits.flatMap(({ raceId, driverId, voided }) =>
      raceId && !voided ? [awardSlot(raceId, driverId)] : [],
    ),
  );
  const awards = Array.from(all.values()).filter(
    (award) => award.origin !== 'AUTOMATIC' || !occupied.has(award.id),
  );
  return { base, all, awards, edits };
}

export async function getAwardManagement(
  db: Prisma.TransactionClient,
  trackId: string,
): Promise<AwardManagement> {
  const [{ awards }, history] = await Promise.all([
    readAwardState(db, trackId),
    db.circuitAwardEvent.findMany({ where: { trackId }, orderBy: { createdAt: 'desc' } }),
  ]);
  return {
    awards,
    history: history.map(({ createdAt, before, after, ...event }) => ({
      ...event,
      createdAt: createdAt.toISOString(),
      before: before as AwardManagement['history'][number]['before'],
      after: after as AwardManagement['history'][number]['after'],
    })),
  };
}
