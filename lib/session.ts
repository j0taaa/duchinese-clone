import { cache } from "react";
import { isDatabaseUnavailable } from "@/lib/db-availability";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getAuth } from "@/auth";
import { prisma } from "@/lib/prisma";

async function getSessionByToken(token: string) {
  const session = await prisma.session.findUnique({
    where: {
      token,
    },
    include: {
      user: true,
    },
  });

  if (!session || session.expiresAt <= new Date()) {
    return null;
  }

  return session;
}

async function getCookieSession(requestHeaders: Headers) {
  if (!requestHeaders.has("cookie")) {
    return null;
  }

  // Check the database so a revoked session is rejected even if its cookie cache is still valid.
  const result = await getAuth().api.getSession({
    headers: requestHeaders,
    query: { disableCookieCache: true, disableRefresh: true },
  });

  return result ? { ...result.session, user: result.user } : null;
}

export const getServerSession = cache(async () => {
  try {
    return await getCookieSession(await headers());
  } catch (error) {
    if (isDatabaseUnavailable(error)) return null;
    throw error;
  }
});

export async function getRequestSession(request: Request) {
  const authorization = request.headers.get("authorization");
  const bearerToken = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length).trim()
    : null;
  const explicitToken =
    request.headers.get("x-mobile-session-token")?.trim() || null;

  const token = bearerToken || explicitToken;

  return token ? getSessionByToken(token) : getCookieSession(request.headers);
}

export async function requireServerSession() {
  const session = await getServerSession();

  if (!session) {
    redirect("/sign-in");
  }

  return session;
}
