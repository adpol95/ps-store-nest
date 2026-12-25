import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  Patch,
  Delete,
  UseGuards,
  ForbiddenException,
  ParseUUIDPipe,
} from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { UserService } from "./user.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { JwtAuthGuard } from "src/auth/guards/jwt-auth/jwt-auth.guard";
import { CurrentUser } from "src/common/decorators/current-user.decorator";

@ApiTags("user")
@Controller("user")
export class UserController {
  constructor(private readonly userService: UserService) {}

  @ApiOperation({
    summary: "[Admin] Создать пользователя",
    description:
      "Временная админская ручка (без выдачи токенов и сессии). Для обычной регистрации используйте POST /auth/register.",
  })
  @Post()
  create(@Body() createUserDto: CreateUserDto) {
    return this.userService.create(createUserDto);
  }
  @Get("me")
  @UseGuards(JwtAuthGuard)
  getMe(@CurrentUser("id") userId: string) {
    return this.userService.findOne(userId);
  }

  @Patch("me")
  @UseGuards(JwtAuthGuard)
  updateMe(
    @CurrentUser("id") currentUserId: string,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return this.userService.update(currentUserId, updateUserDto);
  }

  // @Get(":id")
  // findOne(@Param("id") id: string) {
  //   return this.userService.findOne(id);
  // }

  @Patch(":id")
  @UseGuards(JwtAuthGuard)
  update(
    @Param("id", ParseUUIDPipe) targetId: string,
    @CurrentUser("id") currentUserId: string,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    if (currentUserId !== targetId) {
      throw new ForbiddenException();
    }

    return this.userService.update(targetId, updateUserDto);
  }

  @Delete(":id")
  @UseGuards(JwtAuthGuard)
  remove(
    @Param("id", ParseUUIDPipe) targetId: string,
    @CurrentUser("id") currentUserId: string,
  ) {
    if (currentUserId !== targetId) {
      throw new ForbiddenException();
    }

    return this.userService.remove(targetId);
  }
}
