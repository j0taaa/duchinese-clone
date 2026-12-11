import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";

import { prisma } from "@/lib/prisma";

const isProduction = process.env.NODE_ENV === "production";
const devAllowedHosts = [
  "localhost:3000",
  "127.0.0.1:3000",
  "10.*.*.*:3000",
  "192.168.*.*:3000",
  ...Array.from({ length: 16 }, (_, index) => `172.${index + 16}.*.*:3000`),
];

export const authIpAddressHeaders = ["cf-connecting-ip", "x-forwarded-for"];

function createAuth() {
  return betterAuth({
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: isProduction
      ? process.env.BETTER_AUTH_URL
      : {
          allowedHosts: devAllowedHosts,
          protocol: "http",
          fallback: process.env.BETTER_AUTH_URL || "http://localhost:3000",
        },
    trustedOrigins: isProduction
      ? []
      : devAllowedHosts.map((host) => `http://${host}`),
    advanced: {
      ipAddress: {
        ipAddressHeaders: authIpAddressHeaders,
      },
    },
    database: prismaAdapter(prisma, {
      provider: "postgresql",
    }),
    plugins: [nextCookies()],
    session: {
      cookieCache: {
        enabled: true,
        maxAge: 60 * 5,
      },
    },
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
    },
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  return (auth ??= createAuth());
}
