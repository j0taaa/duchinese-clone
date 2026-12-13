import type { Prisma } from "@/lib/generated/prisma/client";

/** Hold this lock until commit for mutations affecting every episode in a series. */
export async function lockSeries(tx: Prisma.TransactionClient, slug: string) {
  await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(1872400103, hashtext(${slug}))`;
}
