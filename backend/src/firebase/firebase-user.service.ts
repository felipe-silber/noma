import { Injectable, Logger } from '@nestjs/common';
import { DecodedIdToken } from 'firebase-admin/auth';
import { User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Liga a conta do Firebase à linha de `User` no Postgres.
 *
 * A identidade vive no Firebase; aqui guardamos o perfil e todo o conteúdo do
 * app. Na primeira requisição autenticada o usuário é provisionado
 * automaticamente (inclusive quem entra com Google), com um username derivado
 * do email — a tela de cadastro troca depois por um escolhido pela pessoa.
 */
@Injectable()
export class FirebaseUserService {
  private readonly logger = new Logger(FirebaseUserService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findOrCreate(token: DecodedIdToken): Promise<User> {
    const firebaseUid = token.uid;
    const email = (token.email ?? '').toLowerCase();

    const byUid = await this.prisma.user.findUnique({ where: { firebaseUid } });
    if (byUid) return byUid;

    // Conta legada (email/senha): liga o UID do Firebase à linha existente.
    if (email) {
      const byEmail = await this.prisma.user.findUnique({ where: { email } });
      if (byEmail) {
        this.logger.log(`Vinculando conta existente ${email} ao Firebase UID ${firebaseUid}`);
        return this.prisma.user.update({
          where: { id: byEmail.id },
          data: { firebaseUid },
        });
      }
    }

    const username = await this.generateUsername(token);
    return this.prisma.user.create({
      data: {
        firebaseUid,
        email: email || `${firebaseUid}@firebase.local`,
        username,
        displayName: token.name ?? username,
        avatarUrl: token.picture ?? null,
      },
    });
  }

  /** Base o username no email/nome e adiciona sufixo até ficar único. */
  private async generateUsername(token: DecodedIdToken): Promise<string> {
    const raw = (token.email?.split('@')[0] ?? token.name ?? 'noma')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-zA-Z0-9._]/g, '')
      .toLowerCase()
      .slice(0, 20);
    const base = raw.length >= 3 ? raw : `noma${raw}`;

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const candidate = attempt === 0 ? base : `${base}${Math.floor(1000 + Math.random() * 9000)}`;
      const taken = await this.prisma.user.findUnique({ where: { username: candidate } });
      if (!taken) return candidate;
    }
    return `noma${Date.now()}`;
  }
}
