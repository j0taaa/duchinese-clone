import { billingErrorResponse, billingResponse } from "@/lib/billing-http";
import { purchaseDetails, reconcilePurchase } from "@/lib/coin-billing";
import { getCoinBalance } from "@/lib/coins";
import { prisma } from "@/lib/prisma";
import { getRequestSession } from "@/lib/session";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getRequestSession(request);
  if (!session) return billingResponse({ error: "Unauthorized" }, 401);

  try {
    const { id } = await params;
    const userId = session.user.id;
    const purchase = await prisma.coinPurchase.findFirst({ where: { id, userId } });
    if (!purchase) return billingResponse({ error: "Purchase not found." }, 404);

    const reconciled = await reconcilePurchase(purchase);
    return billingResponse({
      purchase: purchaseDetails(reconciled),
      coinBalance: await getCoinBalance(userId),
    });
  } catch (error) {
    return billingErrorResponse(error);
  }
}
