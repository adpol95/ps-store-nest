import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { createOpenApiDocument } from "./openapi.config";

async function exportOpenApi() {
  process.env.DATABASE_URL ??=
    "postgresql://postgres:postgres@localhost:5432/ps_store";
  process.env.JWT_SECRET ??= "openapi-export-placeholder-secret";

  const app = await NestFactory.create(AppModule, { logger: false });
  app.setGlobalPrefix(`/${process.env.API_PREFIX ?? "v1"}`);

  const document = createOpenApiDocument(app);
  const outputPath = resolve(process.cwd(), "openapi.json");

  writeFileSync(outputPath, JSON.stringify(document, null, 2), "utf-8");
  console.log(`OpenAPI schema exported to ${outputPath}`);
  process.exit(0);
}

void exportOpenApi();
