import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUrl, Matches, MaxLength, MinLength } from 'class-validator';

/** Dados de perfil enviados logo após o cadastro no Firebase. */
export class SyncProfileDto {
  @ApiPropertyOptional({ example: 'felipe' })
  @IsOptional()
  @IsString()
  @MinLength(3, { message: 'O username deve ter ao menos 3 caracteres' })
  @MaxLength(30)
  @Matches(/^[a-zA-Z0-9._]+$/, {
    message: 'O username só pode conter letras, números, ponto e underline',
  })
  username?: string;

  @ApiPropertyOptional({ example: 'Felipe Silber' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  displayName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  @IsUrl({ protocols: ['https'], require_protocol: true }, { message: 'avatarUrl deve ser uma URL https' })
  avatarUrl?: string;
}
