import { ApiHideProperty } from "@nestjs/swagger";
import { Exclude, Expose } from "class-transformer";

@Exclude()
export class UserEntity {
  @ApiHideProperty()
  password!: string;

  @Expose()
  id!: string;
  @Expose()
  name!: string;
  @Expose()
  email!: string;
  @Expose()
  country?: string | null;
  @Expose()
  avatarUrl?: string | null;
  @Expose()
  birthDay!: Date;
  @Expose()
  balance!: number;
  @Expose()
  isOnline!: boolean;

  constructor(partial: Partial<UserEntity>) {
    Object.assign(this, partial);
  }
}
