import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';

export enum RankingLocationType {
  city = 'city',
  neighborhood = 'neighborhood',
}

export enum RankingTab {
  restaurants = 'restaurants',
  bars = 'bars',
  friends = 'friends',
}

/** Janela de tempo considerada no ranking (sem valor = desde sempre). */
export enum RankingPeriod {
  weekly = 'weekly',
  monthly = 'monthly',
  yearly = 'yearly',
}

/** Critério de ordenação: melhor avaliados ou mais visitados. */
export enum RankingMetric {
  rated = 'rated',
  visited = 'visited',
}

export class RankingQueryDto extends PaginationDto {
  @ApiPropertyOptional({ enum: RankingLocationType, default: RankingLocationType.city })
  @IsOptional()
  @IsEnum(RankingLocationType)
  locationType?: RankingLocationType = RankingLocationType.city;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  neighborhood?: string;

  @ApiPropertyOptional({ enum: RankingTab, default: RankingTab.restaurants })
  @IsOptional()
  @IsEnum(RankingTab)
  tab?: RankingTab = RankingTab.restaurants;

  @ApiPropertyOptional({ description: 'Filtra por tipo de cozinha' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ enum: RankingPeriod, description: 'Janela de tempo das reviews' })
  @IsOptional()
  @IsEnum(RankingPeriod)
  period?: RankingPeriod;

  @ApiPropertyOptional({ enum: RankingMetric, default: RankingMetric.rated })
  @IsOptional()
  @IsEnum(RankingMetric)
  metric?: RankingMetric = RankingMetric.rated;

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
}
