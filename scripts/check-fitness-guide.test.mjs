import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  filterExercises,
  filterPrograms,
  filterNutritionTips,
  formatWorkoutExercise,
  exercisesForMuscle,
  guideMuscleRegions,
} from '../src/lib/guide.js';

const guideJson = JSON.parse(readFileSync(new URL('../src/data/fitness-guide.json', import.meta.url), 'utf8'));

test('fitness-guide.json contains complete normalized data with English exercise names', () => {
  assert.equal(guideJson.version, 1);
  assert.ok(guideJson.categories.length >= 6);
  assert.ok(guideJson.exercises.length >= 20);
  assert.ok(guideJson.programs.length >= 8);
  assert.ok(guideJson.movementPatterns.length >= 5);
  assert.ok(guideJson.trainingPrinciples.length >= 6);
  assert.ok(guideJson.progressionRules.length >= 5);
  assert.ok(guideJson.nutrition.tips.length >= 10);
  assert.ok(guideJson.nutrition.mealPlans.length >= 3);

  const ids = new Set();
  for (const ex of guideJson.exercises) {
    assert.ok(ex.id && ex.name && ex.category && ex.difficulty);
    assert.ok(!ids.has(ex.id), `duplicate exercise id: ${ex.id}`);
    assert.ok(!/\((?:Dorong|Tarik|Dayung|Angkat|Papan)/i.test(ex.name), `non-English suffix in ${ex.name}`);
    ids.add(ex.id);
    assert.ok(Array.isArray(ex.instructions) && ex.instructions.length > 0);
  }
});

test('filterExercises matches by query, category, and difficulty', () => {
  const pushups = filterExercises(guideJson.exercises, { query: 'push-up' });
  assert.ok(pushups.length >= 1);
  const beginnerOnly = filterExercises(guideJson.exercises, { difficulty: 'Pemula' });
  assert.ok(beginnerOnly.length >= 1);
  assert.ok(beginnerOnly.every((e) => e.difficulty === 'Pemula'));
});

test('filterPrograms finds CrossFit, Hyrox, and Upper/Lower programs cleanly', () => {
  const crossfit = filterPrograms(guideJson.programs, { category: 'CrossFit' });
  assert.ok(crossfit.length >= 1);
  assert.ok(crossfit.some((p) => p.id === 'murph'));
  const hyrox = filterPrograms(guideJson.programs, { query: 'hyrox' });
  assert.ok(hyrox.length >= 1);
  const ul = filterPrograms(guideJson.programs, { query: 'upper' });
  assert.ok(ul.some((p) => p.id === 'upper-lower-4day'));
});

test('filterNutritionTips and formatWorkoutExercise handle optional fields cleanly', () => {
  const pre = filterNutritionTips(guideJson.nutrition.tips, { category: 'pre-workout' });
  assert.ok(pre.length >= 1);
  assert.equal(
    formatWorkoutExercise({ name: 'Pull-Ups', sets: '3', reps: '10', rest: '60s' }),
    'Pull-Ups — 3 set · 10 rep · istirahat 60s'
  );
  assert.equal(formatWorkoutExercise({ name: 'Run', distance: '1 mil' }), 'Run — 1 mil');
});

test('every interactive SVG muscle region maps to at least one exercise', () => {
  for (const [id] of guideMuscleRegions) {
    const matches = exercisesForMuscle(guideJson.exercises, id);
    assert.ok(matches.length >= 1, `expected exercises for muscle region: ${id}`);
  }
});
