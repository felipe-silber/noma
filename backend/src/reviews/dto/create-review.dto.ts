import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Amenity } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsServableImageUrl } from '../../common/is-servable-image-url';
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

/**
 * Hosts aceitos para o link de vídeo.
 *
 * Lista de permissão, não de bloqueio. Um campo de URL livre numa avaliação
 * é vetor de spam: sem isto, qualquer link seria exibido pelo app com a
 * mesma aparência de conteúdo legítimo.
 */
// TikTok ou Instagram (o campo continua se chamando `tiktokUrl` por compatibilidade).
const TIKTOK_HOST = /^https:\/\/([a-z0-9-]+\.)?(tiktok\.com|vm\.tiktok\.com|instagram\.com)\//i;

export class CompanionDto {
  @ApiPropertyOptional({ description: 'userId quando o acompanhante é um amigo' })
  @IsOptional()
  @IsString()
  id?: string;

  @ApiProperty()
  @IsString()
  name!: string;
}

export class CreateReviewDto {
  @ApiProperty()
  @IsString()
  placeId!: string;

  @ApiProperty({ minimum: 0, maximum: 5 })
  @IsNumber()
  @Min(0)
  @Max(5)
  overallRating!: number;

  @ApiProperty({ minimum: 0, maximum: 5 })
  @IsNumber()
  @Min(0)
  @Max(5)
  foodRating!: number;

  @ApiProperty({ minimum: 0, maximum: 5 })
  @IsNumber()
  @Min(0)
  @Max(5)
  serviceRating!: number;

  @ApiProperty({ minimum: 0, maximum: 5 })
  @IsNumber()
  @Min(0)
  @Max(5)
  atmosphereRating!: number;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  pricePerPerson?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reviewText?: string;

  @ApiProperty({ example: '2026-06-14' })
  @IsDateString()
  visitDate!: string;

  @ApiPropertyOptional({ type: [CompanionDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CompanionDto)
  companions?: CompanionDto[];

  @ApiPropertyOptional({ type: [String], description: 'URLs das fotos' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @IsServableImageUrl({ each: true })
  photos?: string[];

  @ApiPropertyOptional({
    description: 'Link de um vídeo do TikTok ou do Instagram sobre a visita',
    example: 'https://www.tiktok.com/@usuario/video/1234567890',
  })
  @IsOptional()
  // String vazia é como o app diz "tire o vídeo desta avaliação". Sem este
  // `ValidateIf`, as regras abaixo a rejeitariam e não haveria como
  // remover um link já associado.
  @ValidateIf((o: CreateReviewDto) => o.tiktokUrl !== '')
  @IsUrl({ require_protocol: true, protocols: ['https'] })
  @Matches(TIKTOK_HOST, {
    message: 'O link precisa ser de um vídeo do TikTok ou do Instagram.',
  })
  tiktokUrl?: string;

  @ApiPropertyOptional({ enum: Amenity, isArray: true, description: 'Comodidades que a pessoa viu no lugar' })
  @IsOptional()
  @IsArray()
  @IsEnum(Amenity, { each: true })
  amenities?: Amenity[];
}
