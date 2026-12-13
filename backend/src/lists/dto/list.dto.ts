import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { IsServableImageUrl } from '../../common/is-servable-image-url';

export class CreateListDto {
  @ApiProperty()
  @IsString()
  @MaxLength(120)
  title!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsServableImageUrl()
  coverImage?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;

  @ApiPropertyOptional({ default: false, description: 'A ordem de placeIds é um ranking' })
  @IsOptional()
  @IsBoolean()
  isRanked?: boolean;

  @ApiPropertyOptional({ type: [String], description: 'IDs dos lugares na ordem desejada' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  placeIds?: string[];
}

export class UpdateListDto extends PartialType(CreateListDto) {}

export class AddListPlaceDto {
  @ApiProperty()
  @IsString()
  placeId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}

export class ReorderListDto {
  @ApiProperty({ type: [String], description: 'IDs dos lugares na nova ordem' })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  placeIds!: string[];
}

export class SearchListsDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Trecho do título ou da descrição' })
  @IsOptional()
  @IsString()
  q?: string;
}
