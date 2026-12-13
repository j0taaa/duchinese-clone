/** A correct recall advances one step. A miss schedules another try in one minute. */
export function scheduleReview(streak: number, known: boolean, now: number) {
  const days = [1, 3, 7, 14, 30];
  const delay = known ? days[Math.min(streak, days.length - 1)] * 86_400_000 : 60_000;
  return { streak: known ? Math.min(streak + 1, days.length) : 0, dueAt: new Date(now + delay) };
}
