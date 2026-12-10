import type { CatalogInput, CatalogKind } from '@ring-racers/shared';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { verify } from './errors.js';

export async function saveCatalog(database: PrismaClient, kind: CatalogKind, input: CatalogInput) {
  const { id, name, imagePath, active, isEmblematic } = input;
  switch (kind) {
    case 'drivers': {
      const data = {
        name,
        portraitPath: imagePath,
        rankingIconPath: input.rankingIconPath,
        minimapIconPath: input.minimapIconPath,
        active,
      };
      return id
        ? database.driver.update({ where: { id }, data })
        : database.driver.create({ data });
    }
    case 'teams': {
      const data = { name, logoPath: imagePath, active };
      return id ? database.team.update({ where: { id }, data }) : database.team.create({ data });
    }
    case 'game-cups': {
      const data = { name, imagePath };
      return id
        ? database.gameCup.update({ where: { id }, data })
        : database.gameCup.create({ data });
    }
    case 'tracks': {
      const data = { name, imagePath, isEmblematic };
      return id ? database.track.update({ where: { id }, data }) : database.track.create({ data });
    }
  }
}

export async function setLineup(database: PrismaClient, driverId: string, teamId: string | null) {
  return database.$transaction(async (tx) => {
    const driver = await tx.driver.findUnique({ where: { id: driverId } });
    verify(driver, 'Piloto inexistente.', 404);
    if (teamId) {
      const team = await tx.team.findUnique({ where: { id: teamId } });
      verify(team?.active && driver.active, 'Selecciona una escudería y un piloto activos.');
      await tx.teamLineup.upsert({
        where: { driverId },
        create: { driverId, teamId },
        update: { teamId },
      });
    } else {
      await tx.teamLineup.deleteMany({ where: { driverId } });
    }
    return { id: driverId };
  });
}
