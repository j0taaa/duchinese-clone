import { NextResponse } from "next/server";

const CORS_HEADERS = {
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Mobile-Session-Token, Idempotency-Key, If-None-Match",
  "Access-Control-Expose-Headers": "X-Generation-Status, ETag, Retry-After",
  "Access-Control-Max-Age": "86400",
} as const;

function getAllowedOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return origin || "*";
}

export function withMobileCors(request: Request, response: NextResponse) {
  response.headers.set("Access-Control-Allow-Origin", getAllowedOrigin(request));
  response.headers.append("Vary", "Origin");
  if (!response.headers.has("Cache-Control")) response.headers.set("Cache-Control", "private, no-store");

  for (const [key, value] of Object.entries(CORS_HEADERS)) {
    response.headers.set(key, value);
  }

  return response;
}

export function mobileJson(
  request: Request,
  body: unknown,
  init?: ResponseInit,
) {
  return withMobileCors(request, NextResponse.json(body, init));
}

export function mobileOptions(request: Request) {
  return withMobileCors(request, new NextResponse(null, { status: 204 }));
}
