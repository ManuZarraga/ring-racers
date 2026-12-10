ALTER TABLE "Driver" ADD COLUMN "catalogKey" TEXT;
ALTER TABLE "Team" ADD COLUMN "catalogKey" TEXT;
ALTER TABLE "Cup" ADD COLUMN "archiveSource" TEXT;
ALTER TABLE "Track" ADD COLUMN "catalogKey" TEXT;

CREATE UNIQUE INDEX "Driver_catalogKey_key" ON "Driver" ("catalogKey");
CREATE UNIQUE INDEX "Team_catalogKey_key" ON "Team" ("catalogKey");
CREATE UNIQUE INDEX "Track_catalogKey_key" ON "Track" ("catalogKey");
CREATE UNIQUE INDEX "Cup_single_active" ON "Cup" ("status") WHERE "status" = 'IN_PROGRESS';

CREATE TABLE "TeamLineup" (
  "driverId" TEXT NOT NULL PRIMARY KEY REFERENCES "Driver" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "teamId" TEXT NOT NULL REFERENCES "Team" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);
CREATE INDEX "TeamLineup_teamId_idx" ON "TeamLineup" ("teamId");

CREATE TABLE "GameCup" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "imagePath" TEXT,
  "rotationOrder" INTEGER
);
CREATE UNIQUE INDEX "GameCup_name_key" ON "GameCup" ("name");
CREATE UNIQUE INDEX "GameCup_rotationOrder_key" ON "GameCup" ("rotationOrder");

ALTER TABLE "Round" ADD COLUMN "gameCupId" TEXT REFERENCES "GameCup" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE TABLE "HistoricalRaceWinner" (
  "cupId" TEXT NOT NULL,
  "roundNumber" INTEGER NOT NULL,
  "raceNumber" INTEGER NOT NULL CHECK ("raceNumber" > 0),
  "driverId" TEXT NOT NULL,
  "trackId" TEXT REFERENCES "Track" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "sourceKey" TEXT NOT NULL,
  PRIMARY KEY ("cupId", "roundNumber", "raceNumber"),
  FOREIGN KEY ("cupId", "roundNumber") REFERENCES "Round" ("cupId", "number") ON DELETE RESTRICT ON UPDATE RESTRICT,
  FOREIGN KEY ("cupId", "driverId") REFERENCES "CupEntry" ("cupId", "driverId") ON DELETE RESTRICT ON UPDATE RESTRICT
);
CREATE UNIQUE INDEX "HistoricalRaceWinner_sourceKey_key" ON "HistoricalRaceWinner" ("sourceKey");
CREATE INDEX "HistoricalRaceWinner_cupId_driverId_idx" ON "HistoricalRaceWinner" ("cupId", "driverId");

CREATE TABLE "HistoricalTeamDoubleFinish" (
  "cupId" TEXT NOT NULL,
  "teamId" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL CHECK ("quantity" > 0),
  "source" TEXT NOT NULL,
  PRIMARY KEY ("cupId", "teamId"),
  FOREIGN KEY ("cupId", "teamId") REFERENCES "CupTeam" ("cupId", "teamId") ON DELETE RESTRICT ON UPDATE RESTRICT
);
