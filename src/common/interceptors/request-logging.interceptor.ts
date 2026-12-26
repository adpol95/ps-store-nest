import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  Logger,
  NestInterceptor,
} from "@nestjs/common";
import { Observable, tap } from "rxjs";
import { type Response } from "express";
import { type RequestWithId } from "../middleware/request-id.middleware";

@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger("HTTP");

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== "http") {
      return next.handle();
    }

    const startedAt = Date.now();
    const http = context.switchToHttp();
    const request = http.getRequest<RequestWithId>();
    const response = http.getResponse<Response>();
    const reqId = request.requestId ?? "-";

    return next.handle().pipe(
      tap({
        next: () => {
          const durationMs = Date.now() - startedAt;
          this.logger.log(
            `[${reqId}] ${request.method} ${request.originalUrl} ${response.statusCode} - ${durationMs}ms`,
          );
        },
        error: (err: unknown) => {
          const durationMs = Date.now() - startedAt;
          const status = err instanceof HttpException ? err.getStatus() : 500;
          this.logger.warn(
            `[${reqId}] ${request.method} ${request.originalUrl} FAILED (${status}) - ${durationMs}ms`,
          );
        },
      }),
    );
  }
}
