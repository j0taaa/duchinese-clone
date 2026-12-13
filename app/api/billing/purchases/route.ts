import { billingErrorResponse, billingResponse } from "@/lib/billing-http";
import { createCoinPurchase, createPurchaseSchema, purchaseDetails } from "@/lib/coin-billing";
import { readRequestBody } from "@/lib/request-body";
import { getRequestSession } from "@/lib/session";

export async function POST(request: Request) {
  const session = await getRequestSession(request);
  if (!session) return billingResponse({ error: "Unauthorized" }, 401);

  if (request.headers.get("content-type")?.split(";")[0]?.trim() !== "application/json") {
    return billingResponse({ error: "Expected a JSON request." }, 415);
  }

  try {
    const raw = await readRequestBody(request, 2_048);
    const body = createPurchaseSchema.safeParse(JSON.parse(raw.toString("utf8")));
    if (!body.success) {
      return billingResponse({ error: body.error.issues[0]?.message ?? "Invalid purchase." }, 400);
    }

    const purchase = await createCoinPurchase(session.user.id, body.data);
    if (purchase.status === "pending" && (purchase.packId !== body.data.packId || purchase.payerName !== body.data.payerName)) {
      return billingResponse({
        purchase: purchaseDetails(purchase),
        error: "A different Pix checkout is open. Resume the original purchase or cancel it before changing packs.",
      }, 409);
    }
    return billingResponse({ purchase: purchaseDetails(purchase) });
  } catch (error) {
    if (error instanceof SyntaxError) return billingResponse({ error: "Invalid JSON request." }, 400);
    return billingErrorResponse(error);
  }
}
