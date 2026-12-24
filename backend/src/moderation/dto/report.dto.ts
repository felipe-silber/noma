import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ContentReportReason, ContentReportTarget } from '@prisma/client';
import { IsEnum, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateContentReportDto {
  @ApiProperty({ enum: ContentReportTarget })
  @IsEnum(ContentReportTarget)
  targetType!: ContentReportTarget;

  @ApiProperty()
  @IsString()
  targetId!: string;

  @ApiProperty({ enum: ContentReportReason })
  @IsEnum(ContentReportReason)
  reason!: ContentReportReason;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  message?: string;
}

export class ResolvePlaceReportDto {
  /**
   * `dismissed`: a sugestão não procede.
   * `fixed`: o time já corrigiu o lugar por outro caminho.
   * `closed`: o lugar fechou — é escondido do mapa e das buscas, e as outras
   * sugestões de "fechou" sobre ele são encerradas junto.
   */
  @ApiProperty({ enum: ['dismissed', 'fixed', 'closed'] })
  @IsIn(['dismissed', 'fixed', 'closed'])
  action!: 'dismissed' | 'fixed' | 'closed';
}

export class ResolveReportDto {
  /**
   * `dismissed`: a denúncia não procede, o conteúdo fica.
   * `removed`: o conteúdo é apagado.
   */
  @ApiProperty({ enum: ['dismissed', 'removed'] })
  @IsIn(['dismissed', 'removed'])
  action!: 'dismissed' | 'removed';
}
