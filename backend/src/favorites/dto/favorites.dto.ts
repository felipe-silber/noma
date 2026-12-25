import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

/** Até 6 lugares por vez: é o limite da seção. */
export const FAVORITES_MAX = 6;

export class AddFavoritesDto {
  @ApiProperty({ type: [String], description: 'Lugares a favoritar, na ordem em que devem entrar no fim da lista' })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(FAVORITES_MAX)
  @ArrayUnique()
  @IsString({ each: true })
  placeIds!: string[];
}

export class ReorderFavoritesDto {
  @ApiProperty({ type: [String], description: 'TODOS os favoritos atuais, na nova ordem' })
  @IsArray()
  @ArrayMaxSize(FAVORITES_MAX)
  @ArrayUnique()
  @IsString({ each: true })
  placeIds!: string[];
}

export class FavoriteCandidatesQueryDto {
  @ApiProperty({ enum: ['saved', 'visited', 'suggested'], required: false })
  @IsOptional()
  @IsIn(['saved', 'visited', 'suggested'])
  tab?: 'saved' | 'visited' | 'suggested';

  @ApiProperty({ required: false, description: 'Busca por nome em todo o catálogo (ignora a aba)' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  q?: string;
}
