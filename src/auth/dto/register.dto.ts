// src/auth/dto/register.dto.ts
import { PickType } from "@nestjs/swagger";
import { CreateUserDto } from "src/user/dto/create-user.dto";

export class RegisterDto extends PickType(CreateUserDto, [
  "name",
  "email",
  "password",
  "birthDay",
  "country",
  "avatarUrl",
] as const) {}
