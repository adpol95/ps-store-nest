import { Module } from "@nestjs/common";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { PrismaModule } from "./prisma/prisma.module";
import { UserModule } from "./user/user.module";
import { AuthModule } from "./auth/auth.module";
import { ConfigModule } from "@nestjs/config";
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from "@nestjs/core";
import { PrismaClientExceptionFilter } from "./common/filters/prisma-client-exception.filter";
import { ProductsModule } from "./products/products.module";
import { NewsModule } from "./news/news.module";
import { FriendsModule } from "./friends/friends.module";
import { AllExceptionsFilter } from "./common/filters/all-exceptions.filter";
import { TokenModule } from "./token/token.module";
import { JwtAuthGuard } from "./token/guards/jwt-auth.guard";
import { RequestLoggingInterceptor } from "./common/interceptors/request-logging.interceptor";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    UserModule,
    AuthModule,
    ProductsModule,
    NewsModule,
    FriendsModule,
    TokenModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_FILTER,
      useClass: PrismaClientExceptionFilter,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: RequestLoggingInterceptor,
    },
  ],
})
export class AppModule {}
