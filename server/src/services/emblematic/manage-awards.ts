import { randomUUID } from 'node:crypto';
import { driversPerCup, type AwardInput } from '@ring-racers/shared';
import { Prisma, type PrismaClient } from '../../generated/prisma/client.js';
import { verify } from '../competition/errors.js';
import { readAwardState } from './award-view.js';

async function resolveRecipient(tx: Prisma.TransactionClient, trackId: string, input: AwardInput) {
  const { driverId, cupId, raceId } = input;
  verify(
    await tx.driver.findUnique({ where: { id: driverId }, select: { id: true } }),
    'Piloto inexistente.',
    404,
  );
  if (cupId) {
    verify(
      await tx.cup.findUnique({ where: { id: cupId }, select: { id: true } }),
      'Copa inexistente.',
      404,
    );
  }
  const entry = cupId
    ? await tx.cupEntry.findUnique({ where: { cupId_driverId: { cupId, driverId } } })
    : null;
  let mismatch = Boolean(cupId && !entry);
  if (raceId) {
    const race = await tx.race.findUnique({
      where: { id: raceId },
      select: {
        trackId: true,
        cupId: true,
        results: { select: { driverId: true, position: true } },
      },
    });
    verify(race, 'Carrera inexistente.', 404);
    verify(
      race.trackId === trackId && race.cupId === cupId,
      'La carrera debe pertenecer al circuito y a la Copa seleccionados.',
    );
    mismatch ||=
      race.results.length === driversPerCup &&
      !race.results.some((result) => result.driverId === driverId && result.position === 1);
  }
  verify(
    !mismatch || input.acknowledgeMismatch,
    'El piloto no coincide con la inscripción o el P1 oficial. Confirmá la discrepancia y documentá el motivo.',
    409,
  );
  return { driverId, cupId, raceId, teamId: entry?.teamId ?? null, mismatch };
}

export async function saveAward(db: PrismaClient, trackId: string, input: AwardInput, id?: string) {
  return db.$transaction(async (tx) => {
    verify(
      await tx.emblematicTrack.findUnique({ where: { trackId } }),
      'Circuito emblemático inexistente.',
      404,
    );
    const { all, base, edits, awards } = await readAwardState(tx, trackId);
    const previous = id ? all.get(id) : undefined;
    if (id) verify(previous && !previous.voided, 'Galardón inexistente o anulado.', 404);
    const { mismatch, ...recipient } = await resolveRecipient(tx, trackId, input);
    const duplicate = awards.find(
      (award) =>
        award.id !== id &&
        !award.voided &&
        award.driverId === input.driverId &&
        (input.raceId
          ? input.raceId === award.raceId
          : !award.raceId && input.cupId === award.cupId && award.note === input.note),
    );
    verify(
      !duplicate,
      'Ya hay un galardón para ese piloto en esta carrera o con la misma evidencia.',
      409,
    );
    const awardId = id ?? `manual:${randomUUID()}`;
    const saved = edits.find((edit) => edit.id === awardId);
    const origin = mismatch || (previous && previous.origin !== 'MANUAL') ? 'CORRECTION' : 'MANUAL';
    const original = saved?.original ?? base.get(awardId) ?? Prisma.DbNull;
    const data = { ...recipient, trackId, origin, note: input.note, voided: false, original };
    const after = await tx.circuitAwardOverride.upsert({
      where: { id: awardId },
      update: data,
      create: { id: awardId, ...data },
    });
    await tx.circuitAwardEvent.create({
      data: {
        trackId,
        awardId,
        action: id ? 'CORRECT' : 'CREATE',
        note: input.note,
        before: previous ?? Prisma.DbNull,
        after,
      },
    });
    return { id: awardId };
  });
}

export async function changeAwardStatus(
  db: PrismaClient,
  trackId: string,
  id: string,
  note: string,
  restore: boolean,
) {
  return db.$transaction(async (tx) => {
    const { base, all, edits, awards } = await readAwardState(tx, trackId);
    const award = all.get(id);
    verify(award, 'Galardón inexistente.', 404);
    const original = base.get(id);
    const edit = edits.find((row) => row.id === id);
    let after;
    if (restore) {
      verify(
        edit && (original || award.voided),
        'El galardón automático original no está disponible.',
        409,
      );
      const restored = original ?? award;
      verify(
        !restored.raceId ||
          !awards.some(
            (other) =>
              other.id !== id &&
              !other.voided &&
              other.raceId === restored.raceId &&
              other.driverId === restored.driverId,
          ),
        'Ya hay otro galardón activo para ese piloto y carrera.',
        409,
      );
      if (original) {
        await tx.circuitAwardOverride.delete({ where: { id } });
        after = original;
      } else {
        verify(
          !edit.original,
          'El galardón automático original ya no figura en el resultado oficial.',
          409,
        );
        after = await tx.circuitAwardOverride.update({ where: { id }, data: { voided: false } });
      }
    } else {
      verify(!award.voided, 'El galardón ya está anulado.', 409);
      after = await tx.circuitAwardOverride.upsert({
        where: { id },
        update: { voided: true },
        create: {
          id,
          trackId,
          driverId: award.driverId,
          cupId: award.cupId,
          raceId: award.raceId,
          teamId: award.teamId,
          origin: 'CORRECTION',
          note,
          voided: true,
          original: award,
        },
      });
    }
    await tx.circuitAwardEvent.create({
      data: {
        trackId,
        awardId: id,
        action: restore ? 'RESTORE' : 'VOID',
        note,
        before: award,
        after,
      },
    });
    return { id };
  });
}
