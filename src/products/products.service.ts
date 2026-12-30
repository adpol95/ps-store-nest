import { Injectable } from "@nestjs/common";
import { GetProductsQueryDto } from "./dto/get-products-query.dto";
import { PrismaService } from "../prisma/prisma.service";
import { Prisma } from "@prisma/client";

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  async findOne(id: string) {
    const product = await this.prisma.product.findUniqueOrThrow({
      where: { id },
      include: { gameDetails: true },
    });

    return product;
  }
  async findAll(query: GetProductsQueryDto) {
    const where: Prisma.ProductWhereInput = {};
    const gameDetailsWhere: Prisma.GameDetailsWhereInput = {};
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;
    const sortBy = query.sortBy ?? "title";
    const order = query.order ?? "asc";

    if (query.category) {
      where.type = query.category;
    }

    if (query.search) {
      where.title = {
        contains: query.search,
        mode: "insensitive", // 👈 Регистронезависимый поиск в Postgres
      };
    }

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.price = {
        gte: query.minPrice,
        lte: query.maxPrice,
      };
    }

    if (query.genre) {
      gameDetailsWhere.genres = { has: query.genre };
    }

    if (query.platform) {
      gameDetailsWhere.platforms = { has: query.platform };
    }

    if (Object.keys(gameDetailsWhere).length > 0) {
      where.gameDetails = gameDetailsWhere;
    }

    const [items, count] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy: [{ [sortBy]: order }, { id: "asc" }],
        take: limit,
        skip,
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      items,
      meta: { total: count, page, limit, totalPages: Math.ceil(count / limit) },
    };
  }
}
