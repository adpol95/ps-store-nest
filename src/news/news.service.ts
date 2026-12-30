import { Injectable } from "@nestjs/common";
import { News, Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { GetNewsQueryDto } from "./dto/get-news-query.dto";
import { NewsEntity, PaginatedNewsResponseDto } from "./entities/news.entity";

@Injectable()
export class NewsService {
  constructor(private prisma: PrismaService) {}

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }

  private toEntity(row: News): NewsEntity {
    return new NewsEntity({
      ...row,
      content: this.isRecord(row.content) ? row.content : {},
    });
  }

  async findAll(query: GetNewsQueryDto): Promise<PaginatedNewsResponseDto> {
    const where: Prisma.NewsWhereInput = {};

    if (query.category) {
      where.category = query.category;
    }

    if (query.search) {
      where.title = {
        contains: query.search,
        mode: "insensitive",
      };
    }

    const limit = query.limit ?? 10;

    const rows = await this.prisma.news.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      ...(query.cursor && {
        cursor: { id: query.cursor },
        skip: 1,
      }),
    });

    const hasMore = rows.length > limit;
    const rawItems = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? rawItems[rawItems.length - 1].id : null;
    const items = rawItems.map((row) => this.toEntity(row));

    return { items, meta: { nextCursor, hasMore, limit } };
  }

  async findOne(id: string): Promise<NewsEntity> {
    const row = await this.prisma.news.findUniqueOrThrow({
      where: { id },
    });

    return this.toEntity(row);
  }
}
