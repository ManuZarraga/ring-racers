BEGIN IMMEDIATE;

CREATE TABLE "TrackImage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "mimeType" TEXT NOT NULL CHECK ("mimeType" IN ('image/png', 'image/jpeg', 'image/webp')),
    "contents" BLOB NOT NULL
);

CREATE TABLE "EmblematicTrack" (
    "trackId" TEXT NOT NULL PRIMARY KEY REFERENCES "Track"("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "displayName" TEXT NOT NULL,
    "assetPath" TEXT,
    "imageId" TEXT REFERENCES "TrackImage"("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "active" BOOLEAN NOT NULL DEFAULT true CHECK ("active" IN (0, 1)),
    "sortOrder" INTEGER NOT NULL DEFAULT 0 CHECK ("sortOrder" >= 0),
    "addedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK ("assetPath" IS NULL OR "imageId" IS NULL)
);
CREATE INDEX "EmblematicTrack_active_sortOrder_idx" ON "EmblematicTrack"("active", "sortOrder");

CREATE TABLE "CircuitVictory" (
    "raceId" TEXT NOT NULL REFERENCES "Race"("id") ON DELETE CASCADE ON UPDATE RESTRICT,
    "driverId" TEXT NOT NULL REFERENCES "Driver"("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "teamId" TEXT NOT NULL REFERENCES "Team"("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    PRIMARY KEY ("raceId", "driverId")
);

CREATE TABLE "CircuitAwardOverride" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "trackId" TEXT NOT NULL REFERENCES "EmblematicTrack"("trackId") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "driverId" TEXT NOT NULL REFERENCES "Driver"("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "teamId" TEXT REFERENCES "Team"("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "cupId" TEXT REFERENCES "Cup"("id") ON DELETE SET NULL ON UPDATE RESTRICT,
    "raceId" TEXT REFERENCES "Race"("id") ON DELETE SET NULL ON UPDATE RESTRICT,
    "origin" TEXT NOT NULL CHECK ("origin" IN ('MANUAL', 'CORRECTION')),
    "voided" BOOLEAN NOT NULL DEFAULT false CHECK ("voided" IN (0, 1)),
    "note" TEXT NOT NULL,
    "original" JSONB
);
CREATE INDEX "CircuitAwardOverride_trackId_idx" ON "CircuitAwardOverride"("trackId");
CREATE INDEX "CircuitAwardOverride_cupId_idx" ON "CircuitAwardOverride"("cupId");
CREATE INDEX "CircuitAwardOverride_raceId_idx" ON "CircuitAwardOverride"("raceId");
CREATE UNIQUE INDEX "CircuitAwardOverride_live_race_driver_key" ON "CircuitAwardOverride"("raceId", "driverId") WHERE "voided" = false AND "raceId" IS NOT NULL;

CREATE TABLE "CircuitAwardEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "trackId" TEXT NOT NULL REFERENCES "EmblematicTrack"("trackId") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "awardId" TEXT NOT NULL,
    "action" TEXT NOT NULL CHECK ("action" IN ('CREATE', 'CORRECT', 'VOID', 'RESTORE')),
    "note" TEXT NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "CircuitAwardEvent_trackId_createdAt_idx" ON "CircuitAwardEvent"("trackId", "createdAt");

INSERT INTO "EmblematicTrack" ("trackId", "displayName", "assetPath")
SELECT "id", "name", "imagePath" FROM "Track" WHERE "isEmblematic" = true;

INSERT INTO "CircuitVictory" ("raceId", "driverId", "teamId")
SELECT result."raceId", result."driverId", result."teamId"
FROM "Result" result
JOIN "Race" race ON race."id" = result."raceId"
JOIN "EmblematicTrack" track ON track."trackId" = race."trackId"
WHERE result."position" = 1
  AND (SELECT count(*) FROM "Result" finish WHERE finish."raceId" = race."id") = 14;

COMMIT;
