-- Até aqui a ordem dos lugares já era guardada (ListPlace.position), mas nada
-- dizia se a lista era um ranking: toda lista voltava como ranqueada na edição
-- e como não ranqueada na tela de detalhe.

ALTER TABLE "List" ADD COLUMN "isRanked" BOOLEAN NOT NULL DEFAULT false;
