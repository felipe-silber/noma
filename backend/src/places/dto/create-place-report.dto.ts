import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PlaceReportType } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreatePlaceReportDto {
  @ApiProperty({ enum: PlaceReportType })
  @IsEnum(PlaceReportType)
  type!: PlaceReportType;

  @ApiPropertyOptional({ description: 'O que está diferente (horário, endereço...)' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  message?: string;
}
