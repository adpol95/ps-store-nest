import { Controller, Get, Param, ParseUUIDPipe, Query } from "@nestjs/common";
import { NewsService } from "./news.service";
import { GetNewsQueryDto } from "./dto/get-news-query.dto";
import { Public } from "src/common/decorators/public.decorator";
import { NewsEntity, PaginatedNewsResponseDto } from "./entities/news.entity";

@Public()
@Controller("news")
export class NewsController {
  constructor(private readonly newsService: NewsService) {}

  @Get()
  findAll(@Query() query: GetNewsQueryDto): Promise<PaginatedNewsResponseDto> {
    return this.newsService.findAll(query);
  }

  @Get(":id")
  findOne(@Param("id", ParseUUIDPipe) id: string): Promise<NewsEntity> {
    return this.newsService.findOne(id);
  }
}
