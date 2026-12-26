import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { type Request } from "express";
import { type JwtPayload } from "src/common/decorators/current-user.decorator";
import { IS_PUBLIC_KEY } from "src/common/decorators/public.decorator";

interface AccessTokenPayload extends JwtPayload {
  type?: "access" | "refresh";
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
  ) {}

  private extractToken(request: Request): string | undefined {
    // 1. Проверяем cookie
    if (request.cookies?.["access_token"]) {
      return request.cookies["access_token"] as string;
    }

    // 2. Проверяем header: Authorization: Bearer <token>
    const authHeader = request.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      return authHeader.slice(7);
    }

    return undefined;
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: JwtPayload }>();

    const accessToken = this.extractToken(request);

    if (!accessToken) {
      throw new UnauthorizedException("No access token provided");
    }

    try {
      const payload =
        await this.jwtService.verifyAsync<AccessTokenPayload>(accessToken);

      if (payload.type !== "access") {
        throw new UnauthorizedException("Invalid token type");
      }

      request.user = { id: payload.id, name: payload.name };
    } catch {
      throw new UnauthorizedException("Invalid or expired access token");
    }

    return true;
  }
}
