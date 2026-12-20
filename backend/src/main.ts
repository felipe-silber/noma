/*
 * A instrumentação do Sentry engancha nos módulos no momento em que eles são
 * carregados, então esta importação precisa vir antes de todas as outras.
 * Mover para baixo não quebra o build — só faz o rastreamento parar de pegar
 * parte das exceções, em silêncio.
 */
import { initSentry } from './observability/sentry';

initSentry();

import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.setGlobalPrefix('api');

  /*
   * Atrás do proxy do Render, sem isto o Express vê o IP do proxy em todas as
   * requisições — e o limite por IP do Throttler vira um teto compartilhado
   * por todos os usuários. `1` = confiar só no primeiro salto (o proxy).
   */
  if (config.get<string>('NODE_ENV') === 'production') {
    app.getHttpAdapter().getInstance().set('trust proxy', 1);
  }

  /*
   * Cabeçalhos de segurança. A API só serve JSON para um app nativo, então a
   * Content-Security-Policy do helmet — pensada para HTML — não tem o que
   * proteger aqui e só atrapalharia o Swagger em desenvolvimento. O resto
   * (HSTS, nosniff, sem X-Powered-By) vale e é de graça.
   */
  app.use(helmet({ contentSecurityPolicy: false }));

  // Em desenvolvimento o app pode chegar de qualquer origem (localhost do
  // simulador, IP da máquina no celular, túnel do Expo), então refletimos a
  // origem. Em produção vale só a lista do FRONTEND_URL.
  const isProduction = config.get<string>('NODE_ENV') === 'production';
  app.enableCors({
    origin: isProduction ? (config.get<string>('FRONTEND_URL')?.split(',') ?? false) : true,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('noma API')
    .setDescription('Backend da rede social gastronômica noma')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  /*
   * Swagger só fora de produção.
   *
   * Em produção, `/docs` publicava a superfície inteira da API — toda rota,
   * todo DTO, todo campo — para qualquer um que soubesse o endereço. É mapa
   * de graça para quem procura o que atacar, sem servir a nenhum usuário do
   * app, que nunca abre essa página.
   */
  if (!isProduction) {
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('docs', app, document);
  }

  const port = config.get<number>('PORT') ?? 3333;
  await app.listen(port);
  if (!process.env.SENTRY_DSN) {
    // eslint-disable-next-line no-console
    console.log('ℹ️  SENTRY_DSN não definido — erros só aparecem neste terminal.');
  }
  // eslint-disable-next-line no-console
  console.log(`🚀 noma API rodando em http://localhost:${port}/api`);
  if (!isProduction) {
    // eslint-disable-next-line no-console
    console.log(`📚 Swagger em http://localhost:${port}/docs`);
  }
}

bootstrap();
