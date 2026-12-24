-- Editar perfil: cozinhas favoritas escolhidas e links (Instagram, TikTok).
ALTER TABLE "User" ADD COLUMN "favoriteCuisines" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "User" ADD COLUMN "instagram" TEXT;
ALTER TABLE "User" ADD COLUMN "tiktok" TEXT;
