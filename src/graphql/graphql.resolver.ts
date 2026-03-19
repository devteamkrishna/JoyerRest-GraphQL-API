import { UseGuards } from '@nestjs/common';
import { Resolver, Query, Mutation, Context } from '@nestjs/graphql';
import { GraphqlService } from './graphql.service';
import { AuthGuard } from '../auth/auth.guard';

@Resolver()
export class GraphqlResolver {
  constructor(private graphqlService: GraphqlService) {}

  @Query(() => String)
  hello(): string {
    return this.graphqlService.getHello();
  }

  @Query(() => String)
  @UseGuards(AuthGuard)
  protectedHello(@Context() context: any): string {
    const user = context.req.user;
    return `Hello ${user?.email || 'authenticated user'}!`;
  }

  @Mutation(() => String)
  testMutation(): string {
    return 'Mutation executed successfully';
  }
}

