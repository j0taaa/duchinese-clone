export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.DATABASE_URL) {
    const { startBillingRecovery } = await import("./lib/coin-recovery");
    startBillingRecovery();
  }
}
