import { UserService } from "./../user/user.service";
import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { LoginDto } from "./dto/login.dto";
import bcrypt from "bcrypt";
import { JwtService } from "@nestjs/jwt";
import { Session } from "@prisma/client";
import type { CreateUserDto } from "src/user/dto/create-user.dto";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly userService: UserService,
  ) {}

  async login(loginDto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: {
        name: loginDto.login,
      },
    });

    if (!user) {
      throw new UnauthorizedException("Неверный логин или пароль");
    }

    const isPasswordMatched = await bcrypt.compare(
      loginDto.password,
      user.password,
    );

    if (!isPasswordMatched) {
      throw new UnauthorizedException("Неверный логин или пароль");
    }

    const tokens = await this.issueTokensAndSession(user);

    return tokens;
  }

  async refresh(refreshToken: string) {
    let payload: { id: string; name: string };
    try {
      payload = await this.jwtService.verifyAsync<{ id: string; name: string }>(
        refreshToken,
      );
    } catch {
      throw new UnauthorizedException("Invalid or expired refresh token");
    }

    const sessions = await this.prisma.session.findMany({
      where: { userId: payload.id },
    });

    let currentSession: Session | null = null;
    for (const session of sessions) {
      const isMatched = await bcrypt.compare(refreshToken, session.tokenHash);
      if (isMatched) {
        currentSession = session;
        break;
      }
    }

    if (!currentSession) {
      throw new UnauthorizedException(
        "Session not found or invalid refresh token",
      );
    }

    if (currentSession.expiresAt < new Date()) {
      await this.prisma.session.delete({ where: { id: currentSession.id } });
      throw new UnauthorizedException("Session expired");
    }

    const newPayload = { id: payload.id, name: payload.name };
    const newRefreshToken = await this.jwtService.signAsync(newPayload, {
      expiresIn: "7d",
    });

    await this.prisma.session.update({
      where: { id: currentSession.id },
      data: {
        tokenHash: await bcrypt.hash(newRefreshToken, 10),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    const newAccessToken = await this.jwtService.signAsync(newPayload);

    return {
      access_token: newAccessToken,
      refresh_token: newRefreshToken,
    };
  }

  async register(createUserDto: CreateUserDto) {
    const isUserExisted = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: createUserDto.email }, { name: createUserDto.name }],
      },
      select: { id: true },
    });

    if (isUserExisted) {
      throw new ConflictException(
        "Пользователь с таким email или именем уже существует",
      );
    }
    const user = await this.userService.create(createUserDto);

    const tokens = await this.issueTokensAndSession(user);

    return {
      user,
      ...tokens,
    };
  }

  private async issueTokensAndSession(user: { id: string; name: string }) {
    const payload = { id: user.id, name: user.name };
    const access_token = await this.jwtService.signAsync(payload);

    const refresh_token = await this.jwtService.signAsync(payload, {
      expiresIn: "7d",
    });

    await this.prisma.session.create({
      data: {
        userId: user.id,
        tokenHash: await bcrypt.hash(refresh_token, 10),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    return { access_token, refresh_token };
  }
}
