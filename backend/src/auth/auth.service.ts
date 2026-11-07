import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { SyncProfileDto } from './dto/sync-profile.dto';

/**
 * A identidade (email/senha, Google, Apple) fica no Firebase Auth. Aqui só
 * cuidamos do perfil no Postgres: o `FirebaseAuthGuard` provisiona a linha do
 * usuário na primeira requisição autenticada e estes métodos completam os
 * dados que o Firebase não tem (username escolhido, display name).
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
  ) {}

  me(userId: string) {
    return this.usersService.buildUserResponse(userId);
  }

  /** Chamado logo após o cadastro no Firebase para gravar o username escolhido. */
  async syncProfile(userId: string, dto: SyncProfileDto) {
    if (dto.username) {
      const taken = await this.prisma.user.findUnique({ where: { username: dto.username } });
      if (taken && taken.id !== userId) throw new ConflictException('Username já está em uso');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.username ? { username: dto.username } : {}),
        ...(dto.displayName ? { displayName: dto.displayName } : {}),
        ...(dto.avatarUrl ? { avatarUrl: dto.avatarUrl } : {}),
      },
    });

    return this.usersService.buildUserResponse(userId);
  }
}
