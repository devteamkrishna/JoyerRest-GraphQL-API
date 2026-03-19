import { Module } from '@nestjs/common';
import { GraphqlResolver } from './graphql.resolver';
import { GraphqlService } from './graphql.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  providers: [GraphqlResolver, GraphqlService],
})
export class GraphqlModule {}

