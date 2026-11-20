export interface TimeOption {
  value: number; // minutes
  label: string;
}

export function formatMinutes(minutes: number): string {
  if (minutes === 0) return 'Not planned';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} hr`;
  return `${h} hr ${m} min`;
}

const STEP = 30;
const MAX = 720; // must match the backend limit (le=720)

export const TIME_OPTIONS: TimeOption[] = Array.from(
  { length: MAX / STEP + 1 },
  (_, i) => ({ value: i * STEP, label: formatMinutes(i * STEP) }),
);
