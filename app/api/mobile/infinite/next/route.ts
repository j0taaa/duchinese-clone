import { infiniteResponse } from "@/lib/infinite-http";
import { mobileOptions, withMobileCors } from "@/lib/mobile-api";

export function OPTIONS(request: Request) {
  return mobileOptions(request);
}

export async function POST(request: Request) {
  return withMobileCors(request, await infiniteResponse(request, true));
}
