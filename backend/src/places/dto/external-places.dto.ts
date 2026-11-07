import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

/** Busca de lugares para as telas de descoberta — sempre no catálogo da noma. */
export class DiscoverPlacesDto {
  @ApiProperty({ description: 'Termo buscado' })
  @IsString()
  @MaxLength(120)
  q = '';

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;

  @ApiPropertyOptional({ description: 'Posição do usuário, para priorizar o que está perto' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  latitude?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  longitude?: number;
}

/**
 * Autocomplete no Google. Só é chamado quando a pessoa pede mais resultados, e
 * o `sessionToken` precisa ser o mesmo durante toda a sessão de digitação — é
 * o que faz o Google cobrar a sessão inteira como uma busca só.
 */
export class ExternalAutocompleteDto {
  @ApiProperty()
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  q!: string;

  @ApiProperty({ description: 'UUID gerado pelo app no início da sessão de busca' })
  @IsString()
  @MinLength(8)
  @MaxLength(64)
  sessionToken!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  latitude?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  longitude?: number;

  @ApiPropertyOptional({ description: 'Candidatos exibidos (cada um custa foto)', default: 5 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  limit = 5;
}

/** Converte um candidato do Google em um lugar da noma. */
export class ResolveExternalPlaceDto {
  @ApiProperty({ description: 'place_id do Google' })
  @IsString()
  @MaxLength(200)
  externalId!: string;

  @ApiPropertyOptional({ description: 'Encerra a sessão de autocomplete que levou até aqui' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  sessionToken?: string;
}
