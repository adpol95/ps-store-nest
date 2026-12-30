import { ApiProperty } from "@nestjs/swagger";
import { NewsCategory } from "@prisma/client";

export class NewsEntity {
  id!: string;
  title!: string;
  slug!: string;

  @ApiProperty({ enum: NewsCategory, enumName: "NewsCategory" })
  category!: NewsCategory;

  coverUrl!: string;
  headerTitle?: string | null;
  authorName?: string | null;
  authorDescription?: string | null;
  mainImgs!: string[];

  @ApiProperty({
    type: "object",
    additionalProperties: true,
    description: "Структурированный JSON-контент статьи",
  })
  content!: Record<string, unknown>;

  publishedAt?: Date | null;
  createdAt!: Date;
  updatedAt!: Date;

  constructor(partial: Partial<NewsEntity>) {
    Object.assign(this, partial);
  }
}

export class NewsCursorMetaDto {
  @ApiProperty({ type: String, nullable: true })
  nextCursor!: string | null;

  hasMore!: boolean;
  limit!: number;
}

export class PaginatedNewsResponseDto {
  items!: NewsEntity[];
  meta!: NewsCursorMetaDto;
}
