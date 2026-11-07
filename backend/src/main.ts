import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.setGlobalPrefix('api');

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
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  const port = config.get<number>('PORT') ?? 3333;
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`🚀 noma API rodando em http://localhost:${port}/api`);
  // eslint-disable-next-line no-console
  console.log(`📚 Swagger em http://localhost:${port}/docs`);
}

bootstrap();
