import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    // Prefer Authorization header, fallback to accessToken cookie
    const header = request.headers?.authorization;
    const cookieToken = request.cookies?.accessToken;

    if (header && typeof header === 'string' && header.startsWith('Bearer ')) {
      // header already set, allow
      return super.canActivate(context);
    }

    if (cookieToken) {
      request.headers.authorization = `Bearer ${cookieToken}`;
      return super.canActivate(context);
    }

    throw new UnauthorizedException('Not logged in');
  }
}
