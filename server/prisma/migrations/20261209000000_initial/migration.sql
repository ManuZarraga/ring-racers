-- CreateTable
CREATE TABLE "Driver" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "iconPath" TEXT,
    "color" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT
);

-- CreateTable
CREATE TABLE "Team" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "logoPath" TEXT,
    "primaryColor" TEXT,
    "secondaryColor" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true
);

-- CreateTable
CREATE TABLE "ScoringSystem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "ScoringPosition" (
    "scoringSystemId" TEXT NOT NULL,
    "position" INTEGER NOT NULL CHECK ("position" > 0),
    "points" INTEGER NOT NULL CHECK ("points" >= 0),

    PRIMARY KEY ("scoringSystemId", "position"),
    CONSTRAINT "ScoringPosition_scoringSystemId_fkey" FOREIGN KEY ("scoringSystemId") REFERENCES "ScoringSystem" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);

-- CreateTable
CREATE TABLE "Cup" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "number" INTEGER NOT NULL CHECK ("number" > 0),
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING' CHECK ("status" IN ('PENDING', 'IN_PROGRESS', 'FINISHED')),
    "startedAt" DATETIME,
    "finishedAt" DATETIME,
    "scoringSystemId" TEXT NOT NULL,
    "standingsSource" TEXT NOT NULL DEFAULT 'RESULTS' CHECK ("standingsSource" IN ('RESULTS', 'OFFICIAL_ARCHIVE')),
    CONSTRAINT "Cup_scoringSystemId_fkey" FOREIGN KEY ("scoringSystemId") REFERENCES "ScoringSystem" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);

-- CreateTable
CREATE TABLE "CupTeam" (
    "cupId" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "recordedName" TEXT,

    PRIMARY KEY ("cupId", "teamId"),
    CONSTRAINT "CupTeam_cupId_fkey" FOREIGN KEY ("cupId") REFERENCES "Cup" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT "CupTeam_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);

-- CreateTable
CREATE TABLE "CupEntry" (
    "cupId" TEXT NOT NULL,
    "driverId" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "recordedName" TEXT,

    PRIMARY KEY ("cupId", "driverId"),
    CONSTRAINT "CupEntry_cupId_teamId_fkey" FOREIGN KEY ("cupId", "teamId") REFERENCES "CupTeam" ("cupId", "teamId") ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT "CupEntry_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);

-- CreateTable
CREATE TABLE "Round" (
    "cupId" TEXT NOT NULL,
    "number" INTEGER NOT NULL CHECK ("number" > 0),
    "name" TEXT NOT NULL,

    PRIMARY KEY ("cupId", "number"),
    CONSTRAINT "Round_cupId_fkey" FOREIGN KEY ("cupId") REFERENCES "Cup" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);

-- CreateTable
CREATE TABLE "Track" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "imagePath" TEXT,
    "isEmblematic" BOOLEAN NOT NULL DEFAULT false,
    "awardTypeId" TEXT,
    CONSTRAINT "Track_awardTypeId_fkey" FOREIGN KEY ("awardTypeId") REFERENCES "AwardType" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);

-- CreateTable
CREATE TABLE "Race" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "cupId" TEXT NOT NULL,
    "roundNumber" INTEGER NOT NULL,
    "number" INTEGER NOT NULL CHECK ("number" > 0),
    "trackId" TEXT NOT NULL,
    "scheduledAt" DATETIME,
    "completedAt" DATETIME,
    CONSTRAINT "Race_cupId_roundNumber_fkey" FOREIGN KEY ("cupId", "roundNumber") REFERENCES "Round" ("cupId", "number") ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT "Race_trackId_fkey" FOREIGN KEY ("trackId") REFERENCES "Track" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);

-- CreateTable
CREATE TABLE "Result" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "raceId" TEXT NOT NULL,
    "cupId" TEXT NOT NULL,
    "driverId" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "position" INTEGER NOT NULL CHECK ("position" > 0),
    "points" INTEGER NOT NULL CHECK ("points" >= 0),
    CONSTRAINT "Result_raceId_cupId_fkey" FOREIGN KEY ("raceId", "cupId") REFERENCES "Race" ("id", "cupId") ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT "Result_cupId_driverId_teamId_fkey" FOREIGN KEY ("cupId", "driverId", "teamId") REFERENCES "CupEntry" ("cupId", "driverId", "teamId") ON DELETE RESTRICT ON UPDATE RESTRICT
);

-- CreateTable
CREATE TABLE "HistoricalDriverStanding" (
    "cupId" TEXT NOT NULL,
    "driverId" TEXT NOT NULL,
    "position" INTEGER NOT NULL CHECK ("position" > 0),
    "points" INTEGER NOT NULL,
    "source" TEXT NOT NULL,

    PRIMARY KEY ("cupId", "driverId"),
    CONSTRAINT "HistoricalDriverStanding_cupId_driverId_fkey" FOREIGN KEY ("cupId", "driverId") REFERENCES "CupEntry" ("cupId", "driverId") ON DELETE RESTRICT ON UPDATE RESTRICT
);

-- CreateTable
CREATE TABLE "HistoricalTeamStanding" (
    "cupId" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "position" INTEGER NOT NULL CHECK ("position" > 0),
    "points" INTEGER NOT NULL,
    "source" TEXT NOT NULL,

    PRIMARY KEY ("cupId", "teamId"),
    CONSTRAINT "HistoricalTeamStanding_cupId_teamId_fkey" FOREIGN KEY ("cupId", "teamId") REFERENCES "CupTeam" ("cupId", "teamId") ON DELETE RESTRICT ON UPDATE RESTRICT
);

-- CreateTable
CREATE TABLE "HistoricalRoundScore" (
    "cupId" TEXT NOT NULL,
    "roundNumber" INTEGER NOT NULL,
    "driverId" TEXT NOT NULL,
    "points" INTEGER NOT NULL,
    "source" TEXT NOT NULL,

    PRIMARY KEY ("cupId", "roundNumber", "driverId"),
    CONSTRAINT "HistoricalRoundScore_cupId_roundNumber_fkey" FOREIGN KEY ("cupId", "roundNumber") REFERENCES "Round" ("cupId", "number") ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT "HistoricalRoundScore_cupId_driverId_fkey" FOREIGN KEY ("cupId", "driverId") REFERENCES "CupEntry" ("cupId", "driverId") ON DELETE RESTRICT ON UPDATE RESTRICT
);

-- CreateTable
CREATE TABLE "AwardType" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "imagePath" TEXT
);

-- CreateTable
CREATE TABLE "HistoricalAward" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "awardTypeId" TEXT NOT NULL,
    "driverId" TEXT,
    "teamId" TEXT,
    "cupId" TEXT,
    "quantity" INTEGER NOT NULL DEFAULT 1 CHECK ("quantity" > 0),
    "sourceKey" TEXT NOT NULL,
    CONSTRAINT "HistoricalAward_recipient_check" CHECK (("driverId" IS NULL) <> ("teamId" IS NULL)),
    CONSTRAINT "HistoricalAward_awardTypeId_fkey" FOREIGN KEY ("awardTypeId") REFERENCES "AwardType" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT "HistoricalAward_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT "HistoricalAward_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT "HistoricalAward_cupId_fkey" FOREIGN KEY ("cupId") REFERENCES "Cup" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);

-- CreateIndex
CREATE UNIQUE INDEX "Driver_name_key" ON "Driver"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Team_name_key" ON "Team"("name");

-- CreateIndex
CREATE UNIQUE INDEX "ScoringSystem_code_key" ON "ScoringSystem"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Cup_number_key" ON "Cup"("number");

-- CreateIndex
CREATE INDEX "Cup_status_number_idx" ON "Cup"("status", "number");

-- CreateIndex
CREATE INDEX "CupTeam_teamId_idx" ON "CupTeam"("teamId");

-- CreateIndex
CREATE INDEX "CupEntry_cupId_teamId_idx" ON "CupEntry"("cupId", "teamId");

-- CreateIndex
CREATE INDEX "CupEntry_driverId_idx" ON "CupEntry"("driverId");

-- CreateIndex
CREATE UNIQUE INDEX "CupEntry_cupId_driverId_teamId_key" ON "CupEntry"("cupId", "driverId", "teamId");

-- CreateIndex
CREATE UNIQUE INDEX "Track_name_key" ON "Track"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Track_awardTypeId_key" ON "Track"("awardTypeId");

-- CreateIndex
CREATE INDEX "Race_trackId_idx" ON "Race"("trackId");

-- CreateIndex
CREATE UNIQUE INDEX "Race_cupId_roundNumber_number_key" ON "Race"("cupId", "roundNumber", "number");

-- CreateIndex
CREATE UNIQUE INDEX "Race_id_cupId_key" ON "Race"("id", "cupId");

-- CreateIndex
CREATE INDEX "Result_cupId_driverId_teamId_idx" ON "Result"("cupId", "driverId", "teamId");

-- CreateIndex
CREATE UNIQUE INDEX "Result_raceId_driverId_key" ON "Result"("raceId", "driverId");

-- CreateIndex
CREATE UNIQUE INDEX "Result_raceId_position_key" ON "Result"("raceId", "position");

-- CreateIndex
CREATE INDEX "HistoricalRoundScore_cupId_driverId_idx" ON "HistoricalRoundScore"("cupId", "driverId");

-- CreateIndex
CREATE UNIQUE INDEX "AwardType_name_key" ON "AwardType"("name");

-- CreateIndex
CREATE UNIQUE INDEX "HistoricalAward_sourceKey_key" ON "HistoricalAward"("sourceKey");

-- CreateIndex
CREATE INDEX "HistoricalAward_driverId_idx" ON "HistoricalAward"("driverId");

-- CreateIndex
CREATE INDEX "HistoricalAward_teamId_idx" ON "HistoricalAward"("teamId");

-- CreateIndex
CREATE INDEX "HistoricalAward_cupId_idx" ON "HistoricalAward"("cupId");

