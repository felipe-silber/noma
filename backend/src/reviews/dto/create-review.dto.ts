import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Amenity } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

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
  photos?: string[];

  @ApiPropertyOptional({ enum: Amenity, isArray: true, description: 'Comodidades que a pessoa viu no lugar' })
  @IsOptional()
  @IsArray()
  @IsEnum(Amenity, { each: true })
  amenities?: Amenity[];
}
