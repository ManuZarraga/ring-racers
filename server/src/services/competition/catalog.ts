import type { PrismaClient } from '../../generated/prisma/client.js';
import { emblematicTracks } from '../seed-foundation.js';

export const rotation = [
  ['Ring Cup', 'Sneaker Cup', 'Spring Cup', 'Barrier Cup', 'Invincible Cup'],
  ['Emerald Cup', 'Extra Cup', 'SPB Cup', 'Rocket Cup', 'Aqua Cup'],
  ['Lightning Cup', 'Flame Cup', 'Super Cup', 'Egg Cup', 'Goggles Cup'],
  ['Timer Cup', 'Grow Cup', 'Chao Cup', 'Wing Cup', 'Mega Cup'],
  ['Phantom Cup', 'Flash Cup', 'Swap Cup', 'Shrink Cup', 'Bomb Cup'],
  ['Power Cup', 'Genesis Cup', 'Skate Cup', 'Recycle Cup A', 'Recycle Cup B'],
];

export const officialTeams = [
  ['Akcell', 'akcell', 'sonic', 'shadow'],
  ['Babylon', 'babylon', 'jet', 'mighty'],
  ['Chaotix', 'chaotix', 'espio', 'vector'],
  ['Futtur', 'futtur', 'silver', 'blaze'],
  ['Gyzoid', 'gyzoid', 'emerl', 'rouge'],
  ['Hi-Spec Robo', 'hi-spec', 'metal-sonic', 'mecha-sonic'],
  ['Hooligans', 'hooligans', 'bean', 'bark'],
  ['Huntersnatch', 'huntersnatch', 'knuckles', 'fang'],
  ['Treasure', 'treasure', 'maruyama', 'headdy'],
  ['Xtreme Tech', 'xtremetech', 'tails', 'dr-robotnik'],
  ['Silent Surge', 'silent-surge', 'whisper', 'surge'],
  ['Ancient Tide', 'ancient-tide', 'tikal', 'chaos-zero'],
  ['Bitstream', 'bitstream', 'vectorman', 'pulseman'],
] as const;

export async function seedCompetitionCatalog(database: PrismaClient) {
  await database.$transaction(
    async (transaction) => {
      for (const [name, catalogKey, ...slugs] of officialTeams) {
        if (await transaction.team.findUnique({ where: { catalogKey } })) continue;
        const existing = await transaction.team.findUnique({ where: { name } });
        if (existing) {
          await transaction.team.update({ where: { id: existing.id }, data: { catalogKey } });
          continue;
        }
        const team = await transaction.team.create({
          data: { name, catalogKey, logoPath: `/assets/teams/${catalogKey}.png` },
        });
        for (const catalogKey of slugs) {
          const { id } = await transaction.driver.findUniqueOrThrow({ where: { catalogKey } });
          await transaction.teamLineup.upsert({
            where: { driverId: id },
            create: { driverId: id, teamId: team.id },
            update: {},
          });
        }
      }

      for (const [index, name] of rotation.flat().entries()) {
        const rotationOrder = index + 1;
        if (await transaction.gameCup.findUnique({ where: { rotationOrder } })) continue;
        await transaction.gameCup.upsert({
          where: { name },
          update: { rotationOrder },
          create: { name, rotationOrder },
        });
      }

      for (const { name, catalogKey } of emblematicTracks) {
        const track = await transaction.track.findUniqueOrThrow({ where: { catalogKey } });
        if (track.awardTypeId) continue;
        const award = await transaction.awardType.upsert({
          where: { name: `Victoria en ${name}` },
          update: {},
          create: { name: `Victoria en ${name}` },
        });
        await transaction.track.update({
          where: { id: track.id },
          data: { awardTypeId: award.id },
        });
      }
    },
    { timeout: 15_000 },
  );
}
