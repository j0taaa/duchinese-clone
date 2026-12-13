import "dotenv/config";

import { prisma } from "@/lib/prisma";
import { seedStories } from "@/lib/seed-stories";
import { seedStarterStories } from "@/lib/seed-service";

async function main() {
  const changed = await seedStarterStories(seedStories);
  console.log(`Updated ${changed} of ${seedStories.length} starter stories.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
