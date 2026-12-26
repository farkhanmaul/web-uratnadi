export const guideMuscleRegions: [string, string][];
export const svgBodySilhouette: string;
export const svgMuscleShapes: {
  shared: [string, string][];
  front: [string, string][];
  back: [string, string][];
};

export function normalizeQuery(q?: string): string;
export function filterExercises(
  exercises: any[],
  opts?: { query?: string; category?: string; difficulty?: string; muscle?: string }
): any[];
export function difficultyTone(level: string): string;
export function exercisesForMuscle(exercises: any[], regionId: string): any[];
