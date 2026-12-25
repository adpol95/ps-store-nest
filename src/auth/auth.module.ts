import { Module } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { AuthController } from "./auth.controller";
import { SessionService } from "./session.service";
import { UserModule } from "src/user/user.module";
import { TokenModule } from "src/token/token.module";

@Module({
  imports: [UserModule, TokenModule],
  controllers: [AuthController],
  providers: [AuthService, SessionService],
})
export class AuthModule {}
