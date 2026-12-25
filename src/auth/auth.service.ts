import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import bcrypt from "bcrypt";
import { randomUUID } from "crypto";
import type { CreateUserDto } from "src/user/dto/create-user.dto";
import { UserService } from "src/user/user.service";
import { LoginDto } from "./dto/login.dto";
import { SessionService } from "./session.service";

const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface RefreshTokenPayload {
  id: string;
  name: string;
  type?: "access" | "refresh";
  jti?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly userService: UserService,
    private readonly sessionService: SessionService,
  ) {}

  async login(loginDto: LoginDto) {
    const user = await this.userService.findByNameForAuth(loginDto.login);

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

    return this.issueTokensAndSession(user);
  }

  async refresh(refreshToken: string) {
    let payload: RefreshTokenPayload;
    try {
      payload =
        await this.jwtService.verifyAsync<RefreshTokenPayload>(refreshToken);
    } catch {
      throw new UnauthorizedException("Invalid or expired refresh token");
    }

    if (payload.type !== "refresh") {
      throw new UnauthorizedException("Invalid refresh token type");
    }

    const currentSession = await this.sessionService.findValidByToken(
      payload.id,
      refreshToken,
    );

    const newRefreshToken = await this.signRefreshToken({
      id: payload.id,
      name: payload.name,
    });

    await this.sessionService.rotate(
      currentSession.id,
      refreshToken,
      newRefreshToken,
      this.getRefreshExpiresAt(),
    );

    const newAccessToken = await this.signAccessToken({
      id: payload.id,
      name: payload.name,
    });

    return {
      access_token: newAccessToken,
      refresh_token: newRefreshToken,
    };
  }

  async register(createUserDto: CreateUserDto) {
    const user = await this.userService.create(createUserDto);
    const tokens = await this.issueTokensAndSession(user);

    return {
      user,
      ...tokens,
    };
  }

  private async issueTokensAndSession(user: { id: string; name: string }) {
    const access_token = await this.signAccessToken(user);
    const refresh_token = await this.signRefreshToken(user);

    await this.sessionService.create(
      user.id,
      refresh_token,
      this.getRefreshExpiresAt(),
    );

    return { access_token, refresh_token };
  }

  private signAccessToken(user: { id: string; name: string }) {
    return this.jwtService.signAsync({
      id: user.id,
      name: user.name,
      type: "access",
    });
  }

  private signRefreshToken(user: { id: string; name: string }) {
    return this.jwtService.signAsync(
      {
        id: user.id,
        name: user.name,
        type: "refresh",
        jti: randomUUID(),
      },
      { expiresIn: "7d" },
    );
  }

  private getRefreshExpiresAt(): Date {
    return new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
  }
}
