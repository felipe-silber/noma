import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { IsServableImageUrl } from '../../common/is-servable-image-url';

export class UpdateProfileDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(30)
  @Matches(/^[a-zA-Z0-9._]+$/, {
    message: 'O username só pode conter letras, números, ponto e underline',
  })
  username?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(280)
  bio?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsServableImageUrl()
  avatar?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  city?: string;

  @ApiPropertyOptional({ type: [String], description: 'Chaves das categorias escolhidas (até 12)' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(30, { each: true })
  favoriteCuisines?: string[];

  @ApiPropertyOptional({ description: '@ do Instagram (com ou sem arroba). Vazio apaga.' })
  @IsOptional()
  @IsString()
  @Matches(/^@?[A-Za-z0-9._]{0,30}$/, { message: 'Use só o @ do Instagram (letras, números, ponto e underline)' })
  instagram?: string;

  @ApiPropertyOptional({ description: '@ do TikTok (com ou sem arroba). Vazio apaga.' })
  @IsOptional()
  @IsString()
  @Matches(/^@?[A-Za-z0-9._]{0,24}$/, { message: 'Use só o @ do TikTok (letras, números, ponto e underline)' })
  tiktok?: string;
}
