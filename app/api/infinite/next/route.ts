import { infiniteResponse } from "@/lib/infinite-http";

export function POST(request: Request) {
  return infiniteResponse(request, false);
}
