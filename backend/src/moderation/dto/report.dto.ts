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

export class ResolveReportDto {
  /**
   * `dismissed`: a denúncia não procede, o conteúdo fica.
   * `removed`: o conteúdo é apagado.
   */
  @ApiProperty({ enum: ['dismissed', 'removed'] })
  @IsIn(['dismissed', 'removed'])
  action!: 'dismissed' | 'removed';
}
