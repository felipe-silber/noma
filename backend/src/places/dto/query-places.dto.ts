import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';

export enum PlaceSort {
  rating = 'rating',
  reviews = 'reviews',
  visits = 'visits',
  recent = 'recent',
}

export class QueryPlacesDto extends PaginationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  neighborhood?: string;

  @ApiPropertyOptional({ description: 'Categoria do lugar (restaurant, bar, ...)' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ description: 'Tipo de cozinha (japonesa, italiana, ...)' })
  @IsOptional()
  @IsString()
  cuisine?: string;

  @ApiPropertyOptional({ enum: PlaceSort })
  @IsOptional()
  @IsEnum(PlaceSort)
  sort?: PlaceSort;

  /**
   * Pede foto do Google para os primeiros cards da listagem.
   *
   * Opcional e desligado por padrão porque **custa**: cada card resolvido é
   * uma chamada de Place Photos, $7 por 1.000, cobrada de novo a cada janela
   * de cache. O teto de quantos cards recebem foto está em
   * `GOOGLE_CARD_PHOTO_LIMIT`.
   *
   * Só mande `true` a partir de tela sem mapa — Home, busca, categoria. O
   * §14.2 proíbe exibir conteúdo da Places API junto de mapa que não seja do
   * Google, e o Explorar usa Apple Maps.
   */
  @ApiPropertyOptional({ description: 'Resolve foto do Google para os primeiros cards' })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  withPhotos?: boolean;
}

export class SearchPlacesDto extends QueryPlacesDto {
  @ApiPropertyOptional({ description: 'Termo de busca por nome, bairro ou cidade' })
  @IsOptional()
  @IsString()
  q?: string;
}

export class NearbyPlacesDto extends PaginationDto {
  @ApiPropertyOptional()
  @Type(() => Number)
  @IsNumber()
  latitude!: number;

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsNumber()
  longitude!: number;

  @ApiPropertyOptional({ description: 'Raio em km', default: 5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  radius = 5;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  category?: string;
}
