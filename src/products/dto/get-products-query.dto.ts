import { ApiPropertyOptional } from "@nestjs/swagger";
import { Platform, ProductType } from "@prisma/client";
import { Type } from "class-transformer";
import {
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from "class-validator";

export class GetProductsQueryDto {
  @ApiPropertyOptional({ enum: ProductType, enumName: "ProductType" })
  @IsOptional()
  @IsEnum(ProductType)
  category?: ProductType;

  @IsString()
  @IsOptional()
  genre?: string;

  @ApiPropertyOptional({ enum: Platform, enumName: "Platform" })
  @IsOptional()
  @IsEnum(Platform)
  platform?: Platform;

  @IsOptional()
  @IsString()
  search?: string;

  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @Min(0)
  minPrice?: number;

  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @Min(0)
  maxPrice?: number;

  @IsOptional()
  @IsIn(["title", "price"])
  sortBy: "title" | "price" = "title";

  @IsOptional()
  @IsIn(["asc", "desc"])
  order?: "asc" | "desc" = "asc";

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  @Min(1)
  page: number = 1;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  @Min(1)
  @Max(100)
  limit: number = 10;
}
