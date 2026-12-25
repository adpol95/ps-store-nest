import { Injectable, UnauthorizedException } from "@nestjs/common";
import { Session } from "@prisma/client";
import { createHash } from "crypto";
import { PrismaService } from "src/prisma/prisma.service";

@Injectable()
export class SessionService {
  constructor(private readonly prisma: PrismaService) {}

  private hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }

  async create(
    userId: string,
    refreshToken: string,
    expiresAt: Date,
  ): Promise<void> {
    await this.prisma.session.create({
      data: {
        userId,
        tokenHash: this.hashToken(refreshToken),
        expiresAt,
      },
    });
  }

  async findValidByToken(
    userId: string,
    refreshToken: string,
  ): Promise<Session> {
    const tokenHash = this.hashToken(refreshToken);

    const currentSession = await this.prisma.session.findFirst({
      where: { userId, tokenHash },
    });

    if (!currentSession) {
      throw new UnauthorizedException(
        "Session not found or invalid refresh token",
      );
    }

    if (currentSession.expiresAt < new Date()) {
      await this.prisma.session.deleteMany({
        where: { id: currentSession.id },
      });
      throw new UnauthorizedException("Session expired");
    }

    return currentSession;
  }

  async rotate(
    sessionId: string,
    previousRefreshToken: string,
    newRefreshToken: string,
    expiresAt: Date,
  ): Promise<void> {
    const { count } = await this.prisma.session.updateMany({
      where: {
        id: sessionId,
        tokenHash: this.hashToken(previousRefreshToken),
        expiresAt: { gt: new Date() },
      },
      data: {
        tokenHash: this.hashToken(newRefreshToken),
        expiresAt,
      },
    });

    if (count === 0) {
      throw new UnauthorizedException(
        "Session expired or already rotated refresh token",
      );
    }
  }
}
