import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { IS_PUBLIC_KEY } from '../../common/decorators/public.decorator';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import { FirebaseAdminService } from '../../firebase/firebase-admin.service';
import { FirebaseUserService } from '../../firebase/firebase-user.service';

function bearerToken(request: Request): string | undefined {
  const header = request.headers.authorization;
  if (!header?.startsWith('Bearer ')) return undefined;
  return header.slice('Bearer '.length).trim() || undefined;
}

/**
 * Guard global: valida o ID token do Firebase e resolve (criando se preciso) o
 * usuário correspondente no banco. Rotas marcadas com @Public() passam direto.
 */
@Injectable()
export class FirebaseAuthGuard implements CanActivate {
  private readonly logger = new Logger(FirebaseAuthGuard.name);

  constructor(
    protected readonly reflector: Reflector,
    protected readonly firebase: FirebaseAdminService,
    protected readonly users: FirebaseUserService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const user = await this.resolveUser(request);
    if (!user) throw new UnauthorizedException('Token inválido ou ausente');

    (request as Request & { user: AuthUser }).user = user;
    return true;
  }

  /** Retorna o usuário autenticado, ou undefined quando não há token válido. */
  protected async resolveUser(request: Request): Promise<AuthUser | undefined> {
    const idToken = bearerToken(request);
    if (!idToken || !this.firebase.isConfigured) return undefined;

    let decoded;
    try {
      decoded = await this.firebase.verifyIdToken(idToken);
    } catch {
      // Token expirado, malformado ou de outro projeto: é problema do cliente.
      return undefined;
    }

    try {
      const user = await this.users.findOrCreate(decoded);
      return { userId: user.id, email: user.email, username: user.username };
    } catch (err) {
      /*
       * O token é válido; quem falhou foi o nosso banco. Responder 401 aqui
       * faria o app achar que a sessão acabou e esconderia o erro real.
       */
      this.logger.error('Falha ao resolver o usuário do token', err instanceof Error ? err.stack : String(err));
      throw new ServiceUnavailableException('Serviço temporariamente indisponível');
    }
  }
}

/**
 * Resolve o usuário quando há token, mas nunca bloqueia a requisição. Usado em
 * rotas públicas que personalizam a resposta para quem está logado
 * (ex.: likedByMe, reviews de amigos).
 */
@Injectable()
export class OptionalFirebaseAuthGuard extends FirebaseAuthGuard {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    try {
      const user = await this.resolveUser(request);
      if (user) (request as Request & { user: AuthUser }).user = user;
    } catch {
      // Rota pública: se o banco falhou ao resolver quem chamou, segue como anônimo.
    }
    return true;
  }
}
