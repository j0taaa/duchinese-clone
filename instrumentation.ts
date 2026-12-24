export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.DATABASE_URL) {
    const { ensureDictionary } = await import("./lib/hanzi-segment");
    ensureDictionary();
    const { startBillingRecovery } = await import("./lib/coin-recovery");
    startBillingRecovery();
  }
}
