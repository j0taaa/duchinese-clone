import { BillingError } from "@/lib/coin-billing";
import { JaymoneyError } from "@/lib/jaymoney";
import { RequestBodyTooLarge } from "@/lib/request-body";

export function billingResponse(data: object, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function billingErrorResponse(error: unknown) {
  if (error instanceof BillingError) return billingResponse({ error: error.message }, error.status);
  if (error instanceof RequestBodyTooLarge) return billingResponse({ error: "Request body is too large." }, 413);
  if (error instanceof JaymoneyError) {
    if (error.code === "amounts_exhausted") {
      return billingResponse({ error: "Pix amounts are temporarily unavailable. Please try again shortly." }, 429);
    }
    console.error("JayMoney request failed", { status: error.status });
    return billingResponse({ error: "Pix is temporarily unavailable. Please try again." }, 502);
  }
  // Database errors can contain purchase details, so log the error type only.
  console.error("Billing request failed", error instanceof Error ? error.name : "unknown error");
  return billingResponse({ error: "Could not complete the billing request. Please try again." }, 500);
}
