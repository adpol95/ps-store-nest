import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { type Request } from "express";

interface JwtPayload {
  id: string;
  name: string;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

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
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: JwtPayload }>();

    const accessToken = this.extractToken(request);

    if (!accessToken) {
      throw new UnauthorizedException("No access token provided");
    }

    try {
      const payload =
        await this.jwtService.verifyAsync<JwtPayload>(accessToken);
      request.user = payload;
    } catch {
      throw new UnauthorizedException("Invalid or expired access token");
    }

    return true;
  }
}
