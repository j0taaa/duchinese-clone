import { billingErrorResponse, billingResponse } from "@/lib/billing-http";
import { cancelCoinPurchase, purchaseDetails, reconcilePurchase } from "@/lib/coin-billing";
import { getCoinBalance } from "@/lib/coins";
import { prisma } from "@/lib/prisma";
import { getRequestSession } from "@/lib/session";

type Context = { params: Promise<{ id: string }> };

export function GET(request: Request, context: Context) {
  return getPurchase(request, context, false);
}

export function POST(request: Request, context: Context) {
  if (request.headers.get("content-type") !== "application/json" ||
      request.headers.get("x-pix-action") !== "cancel") {
    return billingResponse({ error: "Invalid purchase action." }, 400);
  }
  return getPurchase(request, context, true);
}

async function getPurchase(request: Request, { params }: Context, cancel: boolean) {
  const session = await getRequestSession(request);
  if (!session) return billingResponse({ error: "Unauthorized" }, 401);

  try {
    const { id } = await params;
    const userId = session.user.id;
    const purchase = await prisma.coinPurchase.findFirst({ where: { id, userId } });
    if (!purchase) return billingResponse({ error: "Purchase not found." }, 404);

    const reconciled = cancel ? await cancelCoinPurchase(purchase) : await reconcilePurchase(purchase);
    return billingResponse({
      purchase: purchaseDetails(reconciled),
      coinBalance: await getCoinBalance(userId),
    });
  } catch (error) {
    return billingErrorResponse(error);
  }
}
