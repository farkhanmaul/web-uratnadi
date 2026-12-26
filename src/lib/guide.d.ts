export const NUTRITION_LABELS: Record<string, string>;
export const guideMuscleRegions: [string, string, RegExp][];
export const svgBodySilhouette: string;
export const svgMuscleShapes: {
  shared: [string, string][];
  front: [string, string][];
  back: [string, string][];
};

export function normalizeQuery(q?: string): string;
export function filterExercises(exercises: any[], opts?: { query?: string; category?: string; difficulty?: string }): any[];
export function filterPrograms(programs: any[], opts?: { query?: string; category?: string; difficulty?: string }): any[];
export function filterNutritionTips(tips: any[], opts?: { query?: string; category?: string }): any[];
export function formatWorkoutExercise(ex: any): string;
export function difficultyTone(level: string): string;
export function exercisesForMuscle(exercises: any[], regionId: string): any[];
