import { Controller, Get, Param, ParseUUIDPipe, Query } from "@nestjs/common";
import { ProductsService } from "./products.service";
import { GetProductsQueryDto } from "./dto/get-products-query.dto";
import { Public } from "src/common/decorators/public.decorator";
import {
  PaginatedProductsResponseDto,
  ProductDetailEntity,
} from "./entities/product.entity";

@Public()
@Controller("products")
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll(
    @Query() query: GetProductsQueryDto,
  ): Promise<PaginatedProductsResponseDto> {
    return this.productsService.findAll(query);
  }

  @Get(":id")
  findOne(
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<ProductDetailEntity> {
    return this.productsService.findOne(id);
  }
}
