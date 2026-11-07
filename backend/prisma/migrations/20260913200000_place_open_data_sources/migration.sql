-- Fontes abertas (Overture Maps) e vínculo com o Google.
-- Do Google só entra o place_id, único dado que os termos permitem guardar.

ALTER TABLE "Place" ADD COLUMN "overtureId" TEXT;
ALTER TABLE "Place" ADD COLUMN "googlePlaceId" TEXT;
ALTER TABLE "Place" ADD COLUMN "googleMatchedAt" TIMESTAMP(3);
ALTER TABLE "Place" ADD COLUMN "sourceConfidence" DOUBLE PRECISION;
ALTER TABLE "Place" ADD COLUMN "instagram" TEXT;

CREATE UNIQUE INDEX "Place_overtureId_key" ON "Place"("overtureId");
CREATE UNIQUE INDEX "Place_googlePlaceId_key" ON "Place"("googlePlaceId");

-- Pré-filtro por caixa de coordenadas no mapa e na busca por proximidade.
CREATE INDEX "Place_latitude_longitude_idx" ON "Place"("latitude", "longitude");
