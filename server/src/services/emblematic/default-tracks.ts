import type { PrismaClient } from '../../generated/prisma/client.js';
import { eligibleWinners, recoverTrackVictories } from './automatic-awards.js';
import { requireEmblematicSchema } from './catalog.js';

const additionalTracks = [
  ['RR_BlueMountain2', 'Blue Mountain Zone 2', 'RR_BlueMountainZone2_PICTURE.png'],
  ['RR_AzureAxiom', 'Azure Axiom', 'RR_AzureAxiomZone_PICTURE.png'],
  ['RR_AbyssGarden', 'Abyss Garden Zone', 'RR_AbyssGardenZone_PICTURE.png'],
  ['RR_CrimsonCore', 'Crimson Core Zone', 'RR_CrimsonCoreZone_PICTURE.png'],
  ['RR_OperatorsOverspace', "Operator's Overspace", 'RR_OperatorsOverspace_PICTURE.png'],
  ['RR_ThunderPiston', 'Thunder Piston Zone', 'RR_ThunderPistonZone_PICTURE.png'],
] as const;

const confirmations = [
  { mapId: 'RR_BlueMountain2', cup: 9, round: 2, driver: 'dr-robotnik', team: 'xtremetech' },
  { mapId: 'RR_AzureAxiom', cup: 10, driver: 'jet', team: 'babylon' },
] as const;

export async function activateDefaultTracks(db: PrismaClient, apply: boolean) {
  return db.$transaction(
    async (tx) => {
      if (apply) await requireEmblematicSchema(tx);
      const tracks = await tx.track.findMany({
        where: { mapId: { in: additionalTracks.map(([mapId]) => mapId) } },
        select: { id: true, mapId: true },
      });
      const reconciliation = [];
      for (const expected of confirmations) {
        const track = tracks.find(({ mapId }) => mapId === expected.mapId);
        const official = track
          ? await eligibleWinners(tx, {
              trackId: track.id,
              round: { cup: { number: expected.cup } },
            })
          : [];
        const [driver, team] = await Promise.all([
          tx.driver.findUnique({ where: { catalogKey: expected.driver }, select: { id: true } }),
          tx.team.findUnique({ where: { catalogKey: expected.team }, select: { id: true } }),
        ]);
        const match = official.find(
          (winner) =>
            winner.driverId === driver?.id &&
            winner.teamId === team?.id &&
            (!('round' in expected) || winner.roundNumber === expected.round),
        );
        reconciliation.push({
          ...expected,
          status: match ? 'CONFIRMED' : official.length ? 'DISCREPANCY' : 'NO_COMPLETE_RESULT',
          winner: match,
          official,
        });
      }
      const catalog = [];
      for (const [index, [mapId, displayName, filename]] of additionalTracks.entries()) {
        const track = tracks.find((row) => row.mapId === mapId);
        if (!track) throw new Error(`El circuito ${mapId} no está en el catálogo general.`);
        const winners = await eligibleWinners(tx, { trackId: track.id });
        if (apply && !(await tx.emblematicTrack.findUnique({ where: { trackId: track.id } }))) {
          await tx.emblematicTrack.create({
            data: {
              trackId: track.id,
              displayName,
              assetPath: `/assets/tracks/${filename}`,
              sortOrder: (index + 5) * 10,
            },
          });
          await recoverTrackVictories(tx, track.id);
        }
        catalog.push({ ...track, displayName, filename, winners });
      }
      return { applied: apply, catalog, reconciliation };
    },
    { timeout: 15_000 },
  );
}
