-- Guarda o fsq_place_id do Foursquare para não refazer o match a cada
-- enriquecimento de fotos. Não é único: dois registros do OSM podem apontar
-- para o mesmo estabelecimento no Foursquare.

ALTER TABLE "Place" ADD COLUMN "foursquareId" TEXT;

CREATE INDEX "Place_foursquareId_idx" ON "Place"("foursquareId");
