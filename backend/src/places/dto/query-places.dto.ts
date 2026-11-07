import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';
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
