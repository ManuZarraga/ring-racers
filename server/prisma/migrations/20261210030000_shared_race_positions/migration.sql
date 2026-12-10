BEGIN IMMEDIATE;

CREATE TABLE "new_Result" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "raceId" TEXT NOT NULL,
    "cupId" TEXT NOT NULL,
    "driverId" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "finishOrder" INTEGER NOT NULL CHECK (typeof("finishOrder") = 'integer' AND "finishOrder" > 0),
    "position" INTEGER NOT NULL CHECK (typeof("position") = 'integer' AND "position" > 0 AND "position" <= "finishOrder"),
    "points" INTEGER NOT NULL CHECK (typeof("points") = 'integer' AND "points" >= 0),
    CONSTRAINT "Result_raceId_cupId_fkey" FOREIGN KEY ("raceId", "cupId") REFERENCES "Race" ("id", "cupId") ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT "Result_cupId_driverId_teamId_fkey" FOREIGN KEY ("cupId", "driverId", "teamId") REFERENCES "CupEntry" ("cupId", "driverId", "teamId") ON DELETE RESTRICT ON UPDATE RESTRICT
);

INSERT INTO "new_Result" ("id", "raceId", "cupId", "driverId", "teamId", "finishOrder", "position", "points")
SELECT "id", "raceId", "cupId", "driverId", "teamId", "position", "position", "points" FROM "Result";

DROP TABLE "Result";
ALTER TABLE "new_Result" RENAME TO "Result";

CREATE UNIQUE INDEX "Result_raceId_driverId_key" ON "Result"("raceId", "driverId");
CREATE UNIQUE INDEX "Result_raceId_finishOrder_key" ON "Result"("raceId", "finishOrder");
CREATE INDEX "Result_cupId_driverId_teamId_idx" ON "Result"("cupId", "driverId", "teamId");

COMMIT;
