import { ApiProperty } from "@nestjs/swagger";
import { Platform, ProductType } from "@prisma/client";

export class GameDetailsEntity {
  id!: string;
  productId!: string;
  developer!: string;
  rating!: number;
  ageRating!: string;
  genres!: string[];

  @ApiProperty({ enum: Platform, enumName: "Platform", isArray: true })
  platforms!: Platform[];
}

export class ProductEntity {
  id!: string;
  title!: string;
  slug!: string;
  coverUrl!: string;
  price!: number;

  @ApiProperty({ enum: ProductType, enumName: "ProductType" })
  type!: ProductType;
}

export class ProductDetailEntity extends ProductEntity {
  @ApiProperty({ type: () => GameDetailsEntity, nullable: true })
  gameDetails!: GameDetailsEntity | null;
}

export class ProductsPaginationMetaDto {
  total!: number;
  page!: number;
  limit!: number;
  totalPages!: number;
}

export class PaginatedProductsResponseDto {
  items!: ProductEntity[];
  meta!: ProductsPaginationMetaDto;
}
