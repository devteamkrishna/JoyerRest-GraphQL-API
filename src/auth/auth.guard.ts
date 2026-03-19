import {
  Injectable,
  CanActivate,
  ExecutionContext,
  BadRequestException,
} from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { AuthService } from './auth.service';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const ctx = GqlExecutionContext.create(context);
    const request = ctx.getContext().request || context.switchToHttp().getRequest();
    
    const authHeader = request.headers.authorization;
    
    if (!authHeader) {
      throw new BadRequestException('No authorization header');
    }

    const token = authHeader.replace('Bearer ', '');
    
    try {
      const user = await this.authService.validateUser(token);
      request.user = user;
      return true;
    } catch (error) {
      throw new BadRequestException('Invalid token');
    }
  }
}

