import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

const [, , evidencePath, outputPath] = process.argv;
assert(evidencePath && outputPath, 'Indica el JSON de evidencia OOXML y el archivo de salida.');
const workbook = JSON.parse(readFileSync(evidencePath, 'utf8'));
const assetCatalog = JSON.parse(
  readFileSync(new URL('../../assets/characters.json', import.meta.url)),
);
const names = new Map(
  assetCatalog.pilots.flatMap((pilot) =>
    [pilot.display_name, pilot.realname_from_skin].map((name) => [name, pilot.display_name]),
  ),
);
const officialName = (name) => names.get(name.trim());
const spriteKey = (picture) => [picture.media, ...picture.crop].join(':');
const roster = workbook.sheets['ESCUDERÍAS'];
const sprites = new Map(
  roster.pictures
    .filter((picture) => picture.column === 17)
    .map((picture) => [spriteKey(picture), officialName(roster.cells['R' + picture.row])]),
);

// The logo variants were identified visually from xl/media and cross-checked against Historia.
const logos = new Map(
  Object.entries({
    Chaotix: [5, 27],
    Akcell: [21, 30, 31, 32],
    'Xtreme Tech': [20, 33, 34],
    Futtur: [13, 35, 36],
    'Hi-Spec Robo': [6, 28, 29],
    Huntersnatch: [19, 37, 38, 63],
    Babylon: [22, 39, 40],
    Gyzoid: [17],
    Treasure: [14],
    Hooligans: [24],
  }).flatMap(([name, media]) => media.map((id) => ['image' + id + '.png', name])),
);
const sourceFor = (sheet, picture) =>
  `${sheet}!${String.fromCharCode(64 + picture.column)}${picture.row}#${picture.id}`;
const rank = (items) =>
  [...items]
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name))
    .map((item, index, sorted) => ({
      ...item,
      position: sorted.findIndex((row) => row.points === item.points) + 1,
    }));
const sum = (values) => values.reduce((total, value) => total + value, 0);
const issues = [];
const cups = [];
const history = workbook.sheets.Historia;

for (let number = 1; number <= 8; number++) {
  const sheetName = `COPA ${number}`;
  const standingName = `Standings COPA${number}`;
  const sheet = workbook.sheets[sheetName];
  const standing = workbook.sheets[standingName];
  const teams = [];
  const drivers = [];

  for (let line = 4; line <= 28; line += 4) {
    const logo = sheet.pictures.find(
      (item) => item.column === 14 && Math.abs(item.row - line) <= 1,
    );
    const team = logos.get(logo?.media);
    assert(team, `Logo sin identificar en ${sheetName}!N${line}`);
    const pair = [line, line + 2].map((row) => {
      const literal = sheet.cells['C' + row];
      const name = officialName(literal);
      assert(name, `Piloto sin identificar en ${sheetName}!C${row}`);
      const scores = [...'EFGHI'].map((column) => {
        const source = column + row;
        const points = sheet.cells[source];
        assert(Number.isInteger(points), `Puntos inválidos en ${sheetName}!${source}`);
        return { points, source: sheetName + '!' + source };
      });
      const points = sheet.cells['J' + row];
      assert.equal(sum(scores.map((score) => score.points)), points, sheetName + '!J' + row);
      return { name, literal, team, points, source: sheetName + '!J' + row, scores };
    });
    const points = sheet.cells['L' + line];
    assert.equal(sum(pair.map((driver) => driver.points)), points, sheetName + '!L' + line);
    teams.push({
      name: team,
      points,
      source: sheetName + '!L' + line,
      logoSource: sourceFor(sheetName, logo),
    });
    drivers.push(...pair);
  }
  const driverStandings = rank(drivers);
  const teamStandings = rank(teams);
  assert.equal(new Set(teams.map((team) => team.name)).size, 7);
  assert.equal(new Set(drivers.map((driver) => driver.name)).size, 14);
  assert.deepEqual(
    driverStandings.map((r) => r.points),
    drivers.map((_, i) => standing.cells['D' + (i + 3)]),
  );
  assert.deepEqual(
    teamStandings.map((r) => r.points),
    teams.map((_, i) => standing.cells['G' + (i + 3)]),
  );

  for (const [i, column] of [...'CEG'].entries()) {
    const pilotCell = column + (number * 2 + 3);
    const teamCell = column + (number * 2 + 26);
    const { name, points } = driverStandings[i];
    assert.equal(
      history.cells[pilotCell],
      number === 6 && i === 0 ? 'Bark 409 pts' : name + ' ' + points + ' pts',
    );
    if (number === 6 && i === 0) assert.equal(points, 458);
    assert.equal(
      history.cells[teamCell],
      teamStandings[i].name + ' ' + teamStandings[i].points + ' pts',
    );
  }

  const rounds = [...'EFGHI'].map((column, index) => {
    const headerRows = [1, 5, 8, 11, 14, 16];
    assert.equal(standing.cells['I' + headerRows[index]], `RONDA ${index + 1} P1`);
    const evidence = standing.pictures
      .filter(
        (picture) =>
          picture.column >= 9 &&
          picture.column <= 11 &&
          picture.row >= headerRows[index] &&
          picture.row < headerRows[index + 1],
      )
      .sort((a, b) => a.column - b.column || a.x - b.x);
    const missingFirst = number === 2 && (index === 0 || index === 4);
    if (missingFirst) {
      assert.equal(evidence.length, 4);
      assert(evidence[0].column === 9 && evidence[0].x >= 380000);
      issues.push(
        `${standingName}!I${headerRows[index]}: posición gráfica vacía para la carrera 1 de la ronda ${index + 1}.`,
      );
    }
    const winners = evidence.flatMap((picture, race) => {
      const driver = sprites.get(spriteKey(picture));
      const source = sourceFor(standingName, picture);
      if (!driver || !drivers.some((participant) => participant.name === driver)) {
        issues.push(
          `${source}: ganador sin identificar entre los participantes (${spriteKey(picture)}).`,
        );
        return [];
      }
      return [{ raceNumber: race + (missingFirst ? 2 : 1), driver, source }];
    });
    const rawName = sheet.cells[column + 2];
    const name = { 'Emeral Cup': 'Emerald Cup', 'S.P.B Cup': 'SPB Cup' }[rawName] ?? rawName;
    return { name, rawName, source: sheetName + '!' + column + '2', winners };
  });

  assert.equal(standing.cells.M1, 'PODIOS 1-2');
  const doubleFinishes = [];
  for (const picture of standing.pictures.filter(
    (item) => item.row >= 2 && item.row <= 4 && item.column >= 13 && item.column <= 16,
  )) {
    const team = logos.get(picture.media);
    const source = sourceFor(standingName, picture);
    if (!team || !teams.some((entry) => entry.name === team)) {
      issues.push(`${source}: logo de doblete sin identificar (${picture.media}).`);
      continue;
    }
    const aggregate = doubleFinishes.find((entry) => entry.team === team);
    if (aggregate) aggregate.sources.push(source);
    else doubleFinishes.push({ team, sources: [source] });
  }

  cups.push({ number, rounds, drivers: driverStandings, teams: teamStandings, doubleFinishes });
}

const awardTracks = { 10: 'City Scape', 11: 'Speed Highway', 14: 'Death Egg', 17: 'Las Vegas' };
const awards = history.pictures
  .filter((picture) => picture.row === 10 && awardTracks[picture.column])
  .map((picture) => {
    const track = awardTracks[picture.column];
    const driver = sprites.get(spriteKey(picture));
    assert(driver);
    return { track, driver, source: sourceFor('Historia', picture) };
  });
assert.deepEqual(awards.map(({ track, driver }) => [track, driver]).sort(), [
  ['City Scape', 'Fang'],
  ['City Scape', 'Maruyama'],
  ['Death Egg', 'Silver'],
  ['Las Vegas', 'Bean'],
  ['Speed Highway', 'Knuckles'],
]);
assert.deepEqual(
  cups[7].rounds[0].winners.map((winner) => winner.driver),
  ['Headdy', 'Tails', 'Maruyama', 'Tails', 'Rouge'],
);
writeFileSync(
  outputPath,
  JSON.stringify({ sha256: workbook.sha256, cups, awards, issues }, null, 2) + '\n',
  { flag: 'w' },
);
