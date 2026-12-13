const unavailable = new Set(["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "EHOSTUNREACH",
  "ENETUNREACH", "ENOTFOUND", "EAI_AGAIN", "P1001", "P1002", "P1017", "57P01", "57P02", "57P03"]);

export function isDatabaseUnavailable(error: unknown): boolean {
  let cause = error;
  for (let i = 0; i < 5 && cause instanceof Error; i++, cause = cause.cause) {
    const code = "code" in cause ? cause.code : null;
    if (typeof code === "string" && unavailable.has(code)) return true;
    if (cause.message.includes("Failed to identify your database") ||
        /connect (ENOENT .*\.s\.PGSQL|ECONNREFUSED|ETIMEDOUT)|Can't reach database server/i.test(cause.message)) return true;
  }
  return false;
}
