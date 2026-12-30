import type { INestApplication } from "@nestjs/common";
import {
  DocumentBuilder,
  type OpenAPIObject,
  SwaggerModule,
} from "@nestjs/swagger";

export function createOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle("PS Store API")
    .setDescription("PS Store Fullstack OpenAPI Contract")
    .setVersion("1.0")
    .addCookieAuth("access_token")
    .addTag("auth")
    .addTag("user")
    .addTag("products")
    .addTag("news")
    .build();

  return SwaggerModule.createDocument(app, config);
}
