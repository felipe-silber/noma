-- Remove a possibilidade de guardar foto da Places API.
--
-- Os Termos Específicos da Plataforma Google Maps permitem guardar `place_id`
-- (§3) e coordenada por 30 dias (§14.3). O recurso da foto, a URI de mídia e
-- os bytes da imagem não estão nessa lista. Esta migração apaga o que havia
-- sido gravado e remove as colunas e os valores de enum que permitiam gravar —
-- a conformidade passa a ser garantida pelo esquema, não por disciplina.
--
-- A foto do Google continua aparecendo na página do lugar, resolvida ao vivo e
-- mantida só em memória. Ver src/places/google/photo-policy.ts.

-- 1. As fotos do Google que estavam gravadas.
DELETE FROM "PlaceImage" WHERE "source" = 'google_places';

-- 2. Lugares cuja capa era do Google voltam à marca d'água da noma.
UPDATE "Place"
   SET "coverImageUrl"  = NULL,
       "coverImageId"   = NULL,
       "coverImageType" = 'fallback'
 WHERE "coverImageType" = 'google_places';

-- 3. Colunas que só existiam para guardar foto do Google.
DROP INDEX IF EXISTS "PlaceImage_placeId_googlePhotoResource_key";
ALTER TABLE "PlaceImage" DROP COLUMN IF EXISTS "googlePhotoResource";
ALTER TABLE "PlaceImage" DROP COLUMN IF EXISTS "imageUrlExpiresAt";

-- 4. `photoEnrichedAt` marcava a fila de enriquecimento de foto, que não
--    existe mais: não há o que enriquecer quando não se pode guardar.
ALTER TABLE "Place" DROP COLUMN IF EXISTS "photoEnrichedAt";

-- 5. Os valores de enum. Postgres não remove valor de enum, então o tipo é
--    recriado — depois dos passos 1 e 2, nenhuma linha ainda os usa.
ALTER TYPE "PlaceImageSource" RENAME TO "PlaceImageSource_old";
CREATE TYPE "PlaceImageSource" AS ENUM ('noma_user', 'noma_admin');
ALTER TABLE "PlaceImage"
  ALTER COLUMN "source" TYPE "PlaceImageSource"
  USING ("source"::text::"PlaceImageSource");
DROP TYPE "PlaceImageSource_old";

ALTER TYPE "CoverImageType" RENAME TO "CoverImageType_old";
CREATE TYPE "CoverImageType" AS ENUM ('noma_user', 'noma_admin', 'fallback');
ALTER TABLE "Place" ALTER COLUMN "coverImageType" DROP DEFAULT;
ALTER TABLE "Place"
  ALTER COLUMN "coverImageType" TYPE "CoverImageType"
  USING ("coverImageType"::text::"CoverImageType");
ALTER TABLE "Place" ALTER COLUMN "coverImageType" SET DEFAULT 'fallback';
DROP TYPE "CoverImageType_old";
