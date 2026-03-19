import { NestFactory } from '@nestjs/core';
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module';
import multipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import * as path from 'path';

async function bootstrap() {
  const fastifyAdapter = new FastifyAdapter({ logger: true });

  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    fastifyAdapter,
  );

  // Get Fastify instance
  const fastifyInstance = app.getHttpAdapter().getInstance();

  // Register multipart for file uploads
  await fastifyInstance.register(multipart, {
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB
    },
  });

  // Serve static files for uploads
  await fastifyInstance.register(fastifyStatic, {
    root: path.join(process.cwd(), 'uploads'),
    prefix: '/uploads/',
  });

  // Enable CORS
  app.enableCors({
    origin: true,
    credentials: true,
  });

  

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      // Return a single string message instead of an array
      exceptionFactory: (validationErrors = []) => {
        const messages: string[] = [];

        validationErrors.forEach((error: any) => {
          const constraints = error.constraints || {};
          Object.values(constraints).forEach((msg: unknown) => {
            if (typeof msg === 'string') {
              messages.push(msg);
            }
          });
        });

        const message =
          messages.length > 0 ? messages[0] : 'Validation failed';

        return new BadRequestException({
          statusCode: 400,
          message,
          error: 'Bad Request',
        });
      },
    }),
  );

  // Global prefix for API routes
  app.setGlobalPrefix('api');

  const port = process.env.PORT || 3000;
  await app.listen(port, '0.0.0.0');
  console.log(`Application is running on: http://localhost:${port}`);
  console.log(`GraphQL endpoint: http://localhost:${port}/graphql`);
}

bootstrap();

