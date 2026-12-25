-- Favoritos ordenados: o 1º ganha destaque no perfil, e o limite passa de 4 para 6.
-- Quem já tinha favoritos mantém a ordem em que eles apareciam (mais recente primeiro).
ALTER TABLE "FavoritePlace" ADD COLUMN "position" INTEGER NOT NULL DEFAULT 0;

UPDATE "FavoritePlace" AS f
SET "position" = ranked.pos
FROM (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY "userId" ORDER BY "createdAt" DESC) AS pos
  FROM "FavoritePlace"
) AS ranked
WHERE f.id = ranked.id;

CREATE INDEX "FavoritePlace_userId_position_idx" ON "FavoritePlace"("userId", "position");
