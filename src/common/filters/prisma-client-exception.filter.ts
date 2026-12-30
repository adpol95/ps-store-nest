import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { Request, Response } from "express";

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaClientExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaClientExceptionFilter.name);
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    switch (exception.code) {
      case "P2002": {
        const status = HttpStatus.CONFLICT;
        const target = Array.isArray(exception.meta?.target)
          ? ` (${(exception.meta?.target as string[]).join(", ")})`
          : "";

        response.status(status).json({
          statusCode: status,
          message: `Запись с такими уникальными данными уже существует${target}`,
          error: "Conflict",
          timestamp: new Date().toISOString(),
          path: request.url,
        });
        break;
      }
      case "P2003": {
        const status = HttpStatus.BAD_REQUEST;
        response.status(status).json({
          statusCode: status,
          message: "Неверный формат входных данных",
          error: "Bad Request",
          timestamp: new Date().toISOString(),
          path: request.url,
        });
        break;
      }
      case "P2025": {
        const status = HttpStatus.NOT_FOUND;
        response.status(status).json({
          statusCode: status,
          message: "Запрашиваемая запись не найдена",
          error: "Not Found",
          timestamp: new Date().toISOString(),
          path: request.url,
        });
        break;
      }
      default: {
        const status = HttpStatus.INTERNAL_SERVER_ERROR;
        this.logger.error(
          `Prisma error ${exception.code} on ${request.method} ${request.url}: ${exception.message}`,
          exception.stack,
        );
        response.status(status).json({
          statusCode: status,
          message: "Ошибка работы с базой данных",
          error: "Internal Server Error",
          timestamp: new Date().toISOString(),
          path: request.url,
        });
        break;
      }
    }
  }
}
