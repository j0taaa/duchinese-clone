import { z } from "zod";

import { mobileJson, mobileOptions } from "@/lib/mobile-api";
import { mobileEmailAuth } from "@/lib/mobile-auth";

const bodySchema = z.object({
  name: z.string().trim().min(1),
  email: z.string().email(),
  password: z.string().min(8),
});

export function OPTIONS(request: Request) {
  return mobileOptions(request);
}

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));

  if (!parsed.success) {
    return mobileJson(
      request,
      { error: parsed.error.issues[0]?.message ?? "Invalid account details." },
      { status: 400 },
    );
  }

  return mobileEmailAuth(
    request,
    "sign-up",
    parsed.data,
    "Could not create account.",
  );
}
