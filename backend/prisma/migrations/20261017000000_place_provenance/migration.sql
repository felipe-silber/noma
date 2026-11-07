-- Procedência campo a campo + capas neutras saem da contagem de fotografia.
--
-- Duas correções:
--  1. A coluna agora sabe de onde veio o dado. Sem isso não dá para expirar só
--     o cache da Places API (o contrato permite guardar indefinidamente apenas
--     o place_id) nem proteger uma correção feita por um usuário.
--  2. As capas do Unsplash distribuídas por categoria no import NÃO são fotos
--     daqueles estabelecimentos. Contavam como cobertura fotográfica e
--     mantinham 28 mil lugares fora da fila de enriquecimento.

ALTER TABLE "Place" ADD COLUMN "fieldSources" JSONB NOT NULL DEFAULT '{}';
ALTER TABLE "Place" ADD COLUMN "photoEnrichedAt" TIMESTAMP(3);

-- O catálogo existente veio de Overture/OSM/GeoSampa: dado aberto, nosso para
-- guardar sem prazo. Só lugares criados pela Places API nascem com 'google'.
UPDATE "Place"
   SET "fieldSources" = jsonb_build_object(
         'name', 'open_data',
         'address', 'open_data',
         'neighborhood', 'open_data',
         'city', 'open_data',
         'latitude', 'open_data',
         'longitude', 'open_data'
       )
 WHERE "googlePlaceId" IS NULL;

UPDATE "Place"
   SET "fieldSources" = jsonb_build_object(
         'name', 'google',
         'address', 'google',
         'neighborhood', 'google',
         'city', 'google',
         'latitude', 'google',
         'longitude', 'google',
         'primaryType', 'google',
         'googleTypes', 'google',
         'businessStatus', 'google'
       )
 WHERE "googlePlaceId" IS NOT NULL;

-- Capas neutras voltam a ser o que são: ausência de foto. O app passa a
-- desenhar o fallback da noma (nome + categoria + marca), que é honesto, e
-- esses lugares entram na fila de /places/admin/missing-photo.
UPDATE "Place"
   SET "coverImageUrl" = NULL,
       "coverImageType" = 'fallback',
       "coverImageId" = NULL
 WHERE "coverImageUrl" IN (
   'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200',
   'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=1200',
   'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200',
   'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=1200',
   'https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=1200',
   'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=1200',
   'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1200',
   'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=1200',
   'https://images.unsplash.com/photo-1533777857889-4be7c70b33f7?w=1200',
   'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=1200',
   'https://images.unsplash.com/photo-1543007630-9710e4a00a20?w=1200'
 );

-- A fila de enriquecimento é varrida por essas duas colunas.
CREATE INDEX "Place_photoEnrichedAt_idx" ON "Place"("photoEnrichedAt");
CREATE INDEX "Place_googleMatchedAt_idx" ON "Place"("googleMatchedAt");
