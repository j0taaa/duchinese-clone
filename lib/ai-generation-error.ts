export class AiGenerationError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly resetAt?: Date,
    readonly neededCoins?: number,
  ) {
    super(message);
    this.name = "AiGenerationError";
  }
}

export function aiGenerationTimeout() {
  return new AiGenerationError(504, "AI generation took too long. Please try again.");
}
