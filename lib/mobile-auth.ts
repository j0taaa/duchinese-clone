import { authIpAddressHeaders, getAuth } from "@/auth";
import { mobileJson } from "@/lib/mobile-api";

type EmailAuthResult = {
  message?: string;
  token?: string | null;
  user?: { id: string; name: string; email: string; image?: string | null };
};

export async function mobileEmailAuth(
  request: Request,
  action: "sign-in" | "sign-up",
  body: { email: string; password: string; name?: string; rememberMe?: boolean },
  fallbackError: string,
) {
  const headers = new Headers({
    "Content-Type": "application/json",
    "User-Agent": request.headers.get("user-agent") ?? "mobile-app",
  });

  for (const name of authIpAddressHeaders) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  // The handler runs Better Auth's HTTP rate limiter. Direct auth.api calls bypass it.
  const url = new URL(
    `/api/auth/${action}/email`,
    process.env.BETTER_AUTH_URL || "http://localhost:3000",
  );
  const response = await getAuth().handler(
    new Request(url, { method: "POST", headers, body: JSON.stringify(body) }),
  );
  const data = (await response.json().catch(() => ({}))) as EmailAuthResult;

  if (!response.ok || !data.token || !data.user) {
    return mobileJson(
      request,
      { error: data.message ?? fallbackError },
      { status: response.ok ? 401 : response.status },
    );
  }

  return mobileJson(request, {
    ok: true,
    token: data.token,
    user: {
      id: data.user.id,
      name: data.user.name,
      email: data.user.email,
      image: data.user.image ?? null,
    },
  });
}
