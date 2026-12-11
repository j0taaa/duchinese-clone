import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["hanzi"],
  outputFileTracingIncludes: {
    "/*": ["./data/**/*", "./node_modules/hanzi/lib/data/**/*"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          ...(process.env.NODE_ENV === "production"
            ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }]
            : []),
        ],
      },
    ];
  },
  allowedDevOrigins: [
    "0.0.0.0",
    "localhost",
    "*.localhost",
    "127.0.0.1",
    "::1",
    "*.ngrok-free.app",
    "*.ngrok.app",
    "*.ngrok.dev",
    "10.*.*.*",
    ...Array.from({ length: 16 }, (_, index) => `172.${index + 16}.*.*`),
    "192.168.*.*",
    "*.local",
  ],
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
};

export default nextConfig;
