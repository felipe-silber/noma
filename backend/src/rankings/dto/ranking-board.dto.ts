import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

export const BOARD_TYPES = ['places', 'lists', 'people'] as const;
export const BOARD_PERIODS = ['week', 'month', 'year', 'all'] as const;
export const BOARD_METRICS = {
  places: ['visited', 'rated', 'saved', 'trending'],
  lists: ['saved', 'trending', 'places'],
  people: ['reviews', 'followers', 'achievements'],
} as const;

export type BoardType = (typeof BOARD_TYPES)[number];
export type BoardPeriod = (typeof BOARD_PERIODS)[number];

export class RankingBoardDto {
  @ApiPropertyOptional({ enum: BOARD_TYPES, default: 'places' })
  @IsOptional()
  @IsIn(BOARD_TYPES)
  type: BoardType = 'places';

  @ApiPropertyOptional({
    description: 'places: visited|rated|saved|trending · lists: saved|trending|places · people: reviews|followers|achievements',
  })
  @IsOptional()
  @IsIn([...new Set(Object.values(BOARD_METRICS).flat())])
  metric?: string;

  @ApiPropertyOptional({ enum: BOARD_PERIODS, default: 'week' })
  @IsOptional()
  @IsIn(BOARD_PERIODS)
  period: BoardPeriod = 'week';

  @ApiPropertyOptional({ description: 'Só a atividade de quem a pessoa segue', default: false })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true' || value === '1')
  @IsBoolean()
  friendsOnly = false;

  @ApiPropertyOptional({ default: 10, maximum: 30 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(30)
  limit = 10;
}
