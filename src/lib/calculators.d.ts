export function calculateTdee(opts: {
  sex: 'male' | 'female';
  age: number;
  weightKg: number;
  heightCm: number;
  activityFactor: number;
}): {
  bmr: number;
  tdee: number;
  cut: number;
  maintain: number;
  leanBulk: number;
  proteinMin: number;
  proteinMax: number;
  waterLiters: number;
};

export function calculateOneRm(weightKg: number, reps: number): {
  epley: number;
  brzycki: number;
  estimated: number;
  table: { pct: number; reps: string; load: number; focus: string }[];
} | null;

export function formatPace(secPerKm: number): string;
export function formatClock(totalSeconds: number): string;

export function calculateRunningPace(distanceKm: number, totalSeconds: number): {
  pace: string;
  speedKmh: number;
  predictions: Record<string, string>;
} | null;

export function calculateHrZones(age: number, restingHr?: number | null): {
  maxHr: number;
  method: string;
  zones: { zone: string; name: string; range: [number, number]; note: string }[];
};

export function calculateBodyMetrics(opts: {
  sex: 'male' | 'female';
  heightCm: number;
  weightKg: number;
  waistCm: number;
  neckCm: number;
  hipCm?: number;
}): {
  bmi: number;
  whtr: number;
  whtrStatus: string;
  bodyFat: number | null;
  leanMass: number | null;
  ffmi: number | null;
};

export function calculateSleepSchedule(
  wakeTimeHHMM: string,
  latencyMin?: number,
  caffeineHoursBefore?: number
): {
  wakeTime: string;
  cycles: { cycles: number; hours: string; bedtime: string; tag: string }[];
  caffeineCutoff: string;
  windDownStart: string;
} | null;
