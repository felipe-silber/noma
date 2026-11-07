-- Comodidades do lugar ("aceita vale-refeição", "estacionamento no local"…),
-- mostradas na aba "Informações" da tela do estabelecimento e usadas como
-- filtro de múltipla escolha no Explorar.

CREATE TYPE "Amenity" AS ENUM (
  'vale_refeicao',
  'estacionamento',
  'reservas',
  'area_externa',
  'pet_friendly',
  'acessivel',
  'wifi',
  'ar_condicionado',
  'vegetariano',
  'musica_ao_vivo',
  'delivery',
  'cartao'
);

ALTER TABLE "Place" ADD COLUMN "amenities" "Amenity"[] DEFAULT ARRAY[]::"Amenity"[];
