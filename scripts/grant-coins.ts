import "dotenv/config";

import { applyCoinChange } from "@/lib/coins";
import { prisma } from "@/lib/prisma";

async function main() {
  const [email, rawDelta, ...noteParts] = process.argv.slice(2);
  const note = noteParts.join(" ").trim();
  const delta = Number(rawDelta);
  if (!email || !note || !Number.isInteger(delta) || delta === 0 || Math.abs(delta) > 2_147_483_647) {
    throw new Error("Usage: npx tsx scripts/grant-coins.ts <email> <signed integer delta> <note>");
  }

  const balance = await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { email }, select: { id: true } });
    if (!user) throw new Error("No user found for that email address.");
    const updated = await applyCoinChange(tx, { userId: user.id, delta, reason: "admin_adjustment", note });
    if (updated === null) throw new Error("The adjustment would make the balance negative.");
    return updated;
  });

  console.log(`New balance: ${balance} coins.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Could not adjust the coin balance.");
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
