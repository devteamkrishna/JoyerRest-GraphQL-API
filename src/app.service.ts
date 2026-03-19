import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Joyer API - NestJS + Fastify + GraphQL + Supabase';
  }
}

