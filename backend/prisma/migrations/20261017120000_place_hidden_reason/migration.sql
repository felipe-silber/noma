-- Lugar fechado sai do mapa.
--
-- A Places API já devolve `businessStatus` em todo Place Details que a gente
-- faz (está na field mask desde o início) — e estava sendo descartado. Agora
-- vira uma conclusão nossa: o valor cru do Google não é guardado, o que fica
-- é a decisão de esconder o lugar, que é conteúdo da noma e não vence.

CREATE TYPE "PlaceHiddenReason" AS ENUM (
  'closed_permanently',
  'closed_temporarily',
  'duplicate',
  'reported'
);

ALTER TABLE "Place" ADD COLUMN "hiddenReason" "PlaceHiddenReason";
ALTER TABLE "Place" ADD COLUMN "hiddenAt" TIMESTAMP(3);

CREATE INDEX "Place_hiddenReason_idx" ON "Place"("hiddenReason");
