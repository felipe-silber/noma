import { plainToInstance } from 'class-transformer';
import { IsNumber, IsOptional, IsString, validateSync } from 'class-validator';

class EnvironmentVariables {
  @IsString()
  DATABASE_URL!: string;

  // Credenciais do service account do Firebase (Admin SDK). Opcionais para o
  // servidor subir sem elas, mas sem isso toda rota autenticada devolve 401.
  @IsString()
  @IsOptional()
  FIREBASE_PROJECT_ID?: string;

  @IsString()
  @IsOptional()
  FIREBASE_CLIENT_EMAIL?: string;

  @IsString()
  @IsOptional()
  FIREBASE_PRIVATE_KEY?: string;

  // Chave de service account do Foursquare — usada só pelos scripts de
  // importação/enriquecimento de lugares, não pela API em si.
  @IsString()
  @IsOptional()
  FOURSQUARE_SERVICE_KEY?: string;

  // Google Places API (New). Sem a chave, a busca externa fica desligada e a
  // aplicação funciona só com o catálogo próprio — nenhuma tela quebra.
  @IsString()
  @IsOptional()
  GOOGLE_PLACES_API_KEY?: string;

  @IsString()
  @IsOptional()
  GOOGLE_PLACES_LANGUAGE?: string;

  @IsString()
  @IsOptional()
  GOOGLE_PLACES_REGION?: string;

  // Ids de usuário com acesso ao painel do catálogo, separados por vírgula.
  // Vazio = ninguém entra (veja PlacesAdminService).
  @IsString()
  @IsOptional()
  ADMIN_USER_IDS?: string;

  @IsString()
  @IsOptional()
  FRONTEND_URL?: string;

  @IsNumber()
  @IsOptional()
  PORT?: number;
}

export function validateEnv(config: Record<string, unknown>): EnvironmentVariables {
  const validated = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(validated, { skipMissingProperties: false });
  if (errors.length > 0) {
    throw new Error(`Configuração de ambiente inválida: ${errors.toString()}`);
  }
  return validated;
}
