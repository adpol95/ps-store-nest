import { randomUUID } from "node:crypto";
import { type NextFunction, type Request, type Response } from "express";

export type RequestWithId = Request & { requestId?: string };

const SAFE_REQUEST_ID_RE = /^[a-zA-Z0-9._-]{1,128}$/;

export function requestIdMiddleware(
  req: RequestWithId,
  res: Response,
  next: NextFunction,
): void {
  const headerValue = req.headers["x-request-id"];
  const rawId = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  const trimmedId = typeof rawId === "string" ? rawId.trim() : "";

  const requestId = SAFE_REQUEST_ID_RE.test(trimmedId)
    ? trimmedId
    : randomUUID();

  req.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);
  next();
}
