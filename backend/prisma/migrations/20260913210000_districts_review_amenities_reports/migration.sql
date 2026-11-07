-- Distrito oficial do lugar, comodidades informadas nas reviews e sugestões de
-- correção enviadas pelos usuários.

ALTER TABLE "Place" ADD COLUMN "district" TEXT;
CREATE INDEX "Place_district_idx" ON "Place"("district");

ALTER TABLE "Review" ADD COLUMN "amenities" "Amenity"[] DEFAULT ARRAY[]::"Amenity"[];

CREATE TYPE "PlaceReportType" AS ENUM ('closed', 'wrong_info', 'other');

CREATE TABLE "PlaceReport" (
    "id" TEXT NOT NULL,
    "placeId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "PlaceReportType" NOT NULL,
    "message" TEXT,
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PlaceReport_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "PlaceReport_placeId_idx" ON "PlaceReport"("placeId");
CREATE INDEX "PlaceReport_resolved_idx" ON "PlaceReport"("resolved");

ALTER TABLE "PlaceReport" ADD CONSTRAINT "PlaceReport_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "Place"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PlaceReport" ADD CONSTRAINT "PlaceReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
