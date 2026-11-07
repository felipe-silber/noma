import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { SyncProfileDto } from './dto/sync-profile.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Usuário autenticado (cria a conta local no primeiro acesso)',
  })
  me(@CurrentUser('userId') userId: string) {
    return this.authService.me(userId);
  }

  @Post('sync')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Completa o perfil após o cadastro no Firebase' })
  sync(@CurrentUser('userId') userId: string, @Body() dto: SyncProfileDto) {
    return this.authService.syncProfile(userId, dto);
  }
}
