import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import * as cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useLogger(new Logger());
  app.enableCors({
    origin: process.env.CLIENT_URL, // Allow all origins
    credentials: true, // Allow cookies to be sent
  });

  // Parse cookies on incoming requests
  app.use(cookieParser());

  // Enable validation globally
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Strip properties that don't have decorators
      forbidNonWhitelisted: false, // Throw error if unknown properties are sent
      transform: true, // Automatically transform payloads to DTO types
    }),
  );

  await app.listen(process.env.PORT || 3001);
}
bootstrap();
