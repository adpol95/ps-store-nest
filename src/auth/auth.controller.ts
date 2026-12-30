import {
  Controller,
  Post,
  Body,
  Req,
  Res,
  UnauthorizedException,
  HttpCode,
} from "@nestjs/common";
import { CookieOptions, type Request, type Response } from "express";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { Public } from "src/common/decorators/public.decorator";
import { UserEntity } from "src/user/entities/user.entity";
import { ApiTags } from "@nestjs/swagger";

@Controller("auth")
@ApiTags("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}
  private readonly accessTokenCookieOptions: CookieOptions = {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 15 * 60 * 1000,
  };
  private readonly refreshTokenCookieOptions: CookieOptions = {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: `/${process.env.API_PREFIX ?? "v1"}/auth/refresh`,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };

  @Public()
  @Post("login")
  async login(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const tokens = await this.authService.login(loginDto);

    res.cookie(
      "access_token",
      tokens.access_token,
      this.accessTokenCookieOptions,
    );

    res.cookie(
      "refresh_token",
      tokens.refresh_token,
      this.refreshTokenCookieOptions,
    );
  }

  @Public()
  @Post("refresh")
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = req.cookies?.["refresh_token"] as string | undefined;

    if (!refreshToken) {
      throw new UnauthorizedException("Refresh token is required");
    }

    const tokens = await this.authService.refresh(refreshToken);

    res.cookie(
      "access_token",
      tokens.access_token,
      this.accessTokenCookieOptions,
    );

    res.cookie(
      "refresh_token",
      tokens.refresh_token,
      this.refreshTokenCookieOptions,
    );
  }

  @Public()
  @Post("register")
  @HttpCode(201)
  async register(
    @Body() registerDto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<UserEntity> {
    const user = await this.authService.register(registerDto);

    res.cookie(
      "access_token",
      user.access_token,
      this.accessTokenCookieOptions,
    );

    res.cookie(
      "refresh_token",
      user.refresh_token,
      this.refreshTokenCookieOptions,
    );

    return user.user;
  }
}
