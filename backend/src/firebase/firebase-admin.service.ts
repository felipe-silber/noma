import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { App, cert, getApps, initializeApp } from 'firebase-admin/app';
import { DecodedIdToken, getAuth } from 'firebase-admin/auth';

/**
 * Inicializa o Firebase Admin SDK a partir das credenciais de service account
 * definidas no .env e expõe a verificação de ID tokens.
 *
 * As três variáveis vêm do JSON de service account do Firebase:
 *   FIREBASE_PROJECT_ID   -> project_id
 *   FIREBASE_CLIENT_EMAIL -> client_email
 *   FIREBASE_PRIVATE_KEY  -> private_key (com \n escapados)
 */
import { normalizePrivateKey } from './normalize-private-key';

@Injectable()
export class FirebaseAdminService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseAdminService.name);
  private app?: App;

  constructor(private readonly config: ConfigService) {}

  onModuleInit(): void {
    const projectId = this.config.get<string>('FIREBASE_PROJECT_ID');
    const clientEmail = this.config.get<string>('FIREBASE_CLIENT_EMAIL');
    const rawKey = this.config.get<string>('FIREBASE_PRIVATE_KEY');

    if (!projectId || !clientEmail || !rawKey) {
      this.logger.warn(
        'Firebase Admin não configurado (FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY). Rotas autenticadas vão recusar todos os tokens.',
      );
      return;
    }

    /*
     * A chave é normalizada antes de chegar ao Firebase: aspas do JSON, \n
     * literais, quebras reais ou base64 viram o mesmo PEM. Quando nem assim
     * dá, o servidor não sobe — mas com uma mensagem que diz o que corrigir,
     * em vez do "DECODER routines::unsupported" do OpenSSL.
     */
    const normalized = normalizePrivateKey(rawKey);
    if ('error' in normalized) {
      throw new Error(`Firebase Admin: ${normalized.error}`);
    }

    this.app =
      getApps()[0] ??
      initializeApp({
        credential: cert({ projectId, clientEmail, privateKey: normalized.key }),
      });
    this.logger.log(`Firebase Admin inicializado (projeto ${projectId})`);
  }

  get isConfigured(): boolean {
    return !!this.app;
  }

  /** Verifica o ID token do cliente; lança se for inválido/expirado. */
  verifyIdToken(idToken: string): Promise<DecodedIdToken> {
    if (!this.app) {
      throw new Error('Firebase Admin não configurado');
    }
    return getAuth(this.app).verifyIdToken(idToken);
  }
}
