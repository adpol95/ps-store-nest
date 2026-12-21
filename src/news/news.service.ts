import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { GetNewsQueryDto } from "./dto/get-news-query.dto";

@Injectable()
export class NewsService {
  constructor(private prisma: PrismaService) { }

  async findAll(query: GetNewsQueryDto) {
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
    const items = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? items[items.length - 1].id : null;

    return { items, meta: { nextCursor, hasMore, limit } };
  }

  findOne(id: string) {
    return this.prisma.news.findUniqueOrThrow({
      where: { id },
    });
  }
}
