-- Conquistas v2: os grupos passam a ser avaliar, explorar, ocasiões, social e
-- tempo. As linhas antigas são convertidas só para a coluna aceitar o tipo
-- novo; a sincronização do catálogo (AchievementsService) apaga as conquistas
-- que saíram e cria as 18 novas ao subir.
ALTER TYPE "AchievementCategory" RENAME TO "AchievementCategory_old";

CREATE TYPE "AchievementCategory" AS ENUM ('review', 'explore', 'occasion', 'social', 'time');

ALTER TABLE "Achievement"
  ALTER COLUMN "category" TYPE "AchievementCategory"
  USING (
    CASE "category"::text
      WHEN 'reviews' THEN 'review'
      WHEN 'exploration' THEN 'explore'
      WHEN 'cuisine' THEN 'explore'
      WHEN 'bars' THEN 'occasion'
      ELSE 'time'
    END
  )::"AchievementCategory";

DROP TYPE "AchievementCategory_old";
