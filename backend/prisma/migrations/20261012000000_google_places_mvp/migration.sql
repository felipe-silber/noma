-- Integração com a Google Places API (New).
--
-- O Google entra como cobertura: encontra lugares que ainda não existem na
-- noma e empresta foto enquanto não houver uma própria. Tudo que é social
-- (notas, reviews, listas) continua sendo da noma.

-- Busca local tolerante a acento e a erro de digitação ("mani" -> "Maní").
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TYPE "PlaceImageSource" AS ENUM ('noma_user', 'noma_admin', 'google_places');
CREATE TYPE "CoverImageType" AS ENUM ('noma_user', 'noma_admin', 'google_places', 'fallback');

ALTER TABLE "Place" ADD COLUMN "normalizedName" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Place" ADD COLUMN "aliases" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Place" ADD COLUMN "primaryType" TEXT;
ALTER TABLE "Place" ADD COLUMN "googleTypes" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Place" ADD COLUMN "businessStatus" TEXT;
ALTER TABLE "Place" ADD COLUMN "coverImageType" "CoverImageType" NOT NULL DEFAULT 'fallback';
ALTER TABLE "Place" ADD COLUMN "coverImageId" TEXT;

-- Preenche o nome normalizado do catálogo que já existe.
UPDATE "Place" SET "normalizedName" = lower(unaccent("name"));

-- Lugares que já têm foto entram como capa administrativa; o resto fica em
-- `fallback` e aparece na fila de enriquecimento.
UPDATE "Place"
   SET "coverImageType" = 'noma_admin'
 WHERE "coverImageUrl" IS NOT NULL AND "coverImageUrl" <> '';

CREATE INDEX "Place_normalizedName_idx" ON "Place"("normalizedName");
CREATE INDEX "Place_coverImageType_idx" ON "Place"("coverImageType");
-- Usado pelo similarity() da busca local.
CREATE INDEX "Place_normalizedName_trgm_idx" ON "Place" USING GIN ("normalizedName" gin_trgm_ops);

CREATE TABLE "PlaceImage" (
    "id" TEXT NOT NULL,
    "placeId" TEXT NOT NULL,
    "source" "PlaceImageSource" NOT NULL,
    "imageUrl" TEXT,
    "googlePhotoResource" TEXT,
    "imageUrlExpiresAt" TIMESTAMP(3),
    "attributionText" TEXT,
    "attributionUri" TEXT,
    "width" INTEGER,
    "height" INTEGER,
    "isCover" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlaceImage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "PlaceImage_placeId_idx" ON "PlaceImage"("placeId");
CREATE UNIQUE INDEX "PlaceImage_placeId_googlePhotoResource_key"
    ON "PlaceImage"("placeId", "googlePhotoResource");

ALTER TABLE "PlaceImage" ADD CONSTRAINT "PlaceImage_placeId_fkey"
    FOREIGN KEY ("placeId") REFERENCES "Place"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "PlacesApiUsage" (
    "id" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "metric" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PlacesApiUsage_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PlacesApiUsage_day_metric_key" ON "PlacesApiUsage"("day", "metric");
CREATE INDEX "PlacesApiUsage_day_idx" ON "PlacesApiUsage"("day");
