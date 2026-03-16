// Retry schedule: delay in seconds before next attempt
// Attempt 1: immediate (0s)
// Attempt 2: 30s
// Attempt 3: 5m (300s)
// Attempt 4: 30m (1800s)
// Attempt 5: 2h (7200s)
// After attempt 5: dead
const BACKOFF_SCHEDULE_SECONDS = [0, 30, 300, 1800, 7200];

export const MAX_ATTEMPTS = 5;

export function getRetryDelaySeconds(attemptNumber: number): number | null {
  const index = attemptNumber - 1;
  if (index >= BACKOFF_SCHEDULE_SECONDS.length) return null;
  return BACKOFF_SCHEDULE_SECONDS[index];
}
