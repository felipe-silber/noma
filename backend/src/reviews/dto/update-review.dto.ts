import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateReviewDto } from './create-review.dto';

// Não permite trocar o lugar de uma review já criada.
export class UpdateReviewDto extends PartialType(OmitType(CreateReviewDto, ['placeId'] as const)) {}
