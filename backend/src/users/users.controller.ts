import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateUsernameDto } from './dto/update-username.dto';
import { SearchUsersDto } from './dto/search-users.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { OptionalFirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';
import { PaginationDto } from '../common/dto/pagination.dto';

class UpdateAvatarDto {
  avatar!: string;
}

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Perfil do usuário autenticado' })
  getMe(@CurrentUser('userId') userId: string) {
    return this.usersService.buildUserResponse(userId);
  }

  @Patch('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualiza o perfil' })
  updateMe(@CurrentUser('userId') userId: string, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(userId, dto);
  }

  /*
   * Precisa vir antes de qualquer rota ':param' com DELETE — não há nenhuma
   * hoje, mas a de seguir usa ':userId', e "me" cairia nela se a ordem
   * mudasse.
   */
  @Delete('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Apaga a conta e todo o conteúdo dela' })
  async deleteMe(@CurrentUser('userId') userId: string) {
    const { firebaseUid } = await this.usersService.deleteAccount(userId);
    /*
     * O app usa isto para apagar também a credencial no Firebase, que é onde
     * a identidade mora. A ordem é essa de propósito: se o Firebase falhar,
     * sobra uma credencial sem perfil — a pessoa entra e o app a trata como
     * conta nova. O inverso (perfil sem credencial) deixaria dados de alguém
     * que pediu para sair.
     */
    return { deleted: true, firebaseUid };
  }

  @Patch('me/avatar')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualiza a foto de perfil' })
  updateAvatar(@CurrentUser('userId') userId: string, @Body() dto: UpdateAvatarDto) {
    return this.usersService.updateAvatar(userId, dto.avatar);
  }

  @Patch('me/username')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualiza o username' })
  updateUsername(@CurrentUser('userId') userId: string, @Body() dto: UpdateUsernameDto) {
    return this.usersService.updateUsername(userId, dto.username);
  }

  // Antes de ':username', senão "search" seria lido como username.
  @Get('search')
  @Public()
  @UseGuards(OptionalFirebaseAuthGuard)
  @ApiOperation({ summary: 'Busca usuários por @ ou nome' })
  search(@Query() query: SearchUsersDto, @CurrentUser('userId') viewerId?: string) {
    return this.usersService.search(query.q ?? '', query.page, query.limit, viewerId);
  }

  @Get(':username')
  @Public()
  @UseGuards(OptionalFirebaseAuthGuard)
  @ApiOperation({ summary: 'Perfil público por username' })
  getByUsername(@Param('username') username: string, @CurrentUser('userId') viewerId?: string) {
    return this.usersService.getByUsername(username, viewerId);
  }

  @Get(':userId/followers')
  @Public()
  @ApiOperation({ summary: 'Lista seguidores' })
  followers(@Param('userId') userId: string, @Query() pagination: PaginationDto) {
    return this.usersService.listFollowers(userId, pagination.page, pagination.limit);
  }

  @Get(':userId/following')
  @Public()
  @ApiOperation({ summary: 'Lista quem o usuário segue' })
  following(@Param('userId') userId: string, @Query() pagination: PaginationDto) {
    return this.usersService.listFollowing(userId, pagination.page, pagination.limit);
  }

  @Post(':userId/follow')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Seguir um usuário' })
  follow(@CurrentUser('userId') followerId: string, @Param('userId') userId: string) {
    return this.usersService.follow(followerId, userId);
  }

  @Delete(':userId/follow')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Deixar de seguir um usuário' })
  unfollow(@CurrentUser('userId') followerId: string, @Param('userId') userId: string) {
    return this.usersService.unfollow(followerId, userId);
  }
}
