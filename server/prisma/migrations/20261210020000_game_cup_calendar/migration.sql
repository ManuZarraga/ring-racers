ALTER TABLE "GameCup" ADD COLUMN "catalogKey" TEXT;
ALTER TABLE "GameCup" ADD COLUMN "headerPath" TEXT;
ALTER TABLE "Track" ADD COLUMN "mapId" TEXT;

CREATE UNIQUE INDEX "GameCup_catalogKey_key" ON "GameCup"("catalogKey");
CREATE UNIQUE INDEX "Track_mapId_key" ON "Track"("mapId");

CREATE TABLE "GameCupTrack" (
    "gameCupId" TEXT NOT NULL,
    "trackId" TEXT NOT NULL,
    "position" INTEGER NOT NULL CHECK ("position" > 0),
    PRIMARY KEY ("gameCupId", "trackId"),
    FOREIGN KEY ("gameCupId") REFERENCES "GameCup"("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    FOREIGN KEY ("trackId") REFERENCES "Track"("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);

CREATE UNIQUE INDEX "GameCupTrack_gameCupId_position_key" ON "GameCupTrack"("gameCupId", "position");
CREATE INDEX "GameCupTrack_trackId_idx" ON "GameCupTrack"("trackId");
