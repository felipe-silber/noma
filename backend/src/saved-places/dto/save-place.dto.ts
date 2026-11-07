import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { SavedListType } from '@prisma/client';

export class SavePlaceDto {
  @ApiPropertyOptional({ enum: SavedListType, default: SavedListType.want_to_go })
  @IsOptional()
  @IsEnum(SavedListType)
  listType?: SavedListType;
}

export class QuerySavedDto {
  @ApiPropertyOptional({ enum: SavedListType })
  @IsOptional()
  @IsEnum(SavedListType)
  listType?: SavedListType;
}
