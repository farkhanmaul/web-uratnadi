import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { filterExercises, exercisesForMuscle, guideMuscleRegions, difficultyTone } from '../src/lib/guide.js';
import {
  calculateTdee,
  calculateOneRm,
  calculateRunningPace,
  calculateHrZones,
  calculateBodyMetrics,
  calculateSleepSchedule,
} from '../src/lib/calculators.js';

const { exercises } = JSON.parse(readFileSync(new URL('../src/data/exercises.json', import.meta.url), 'utf8'));
const guide = JSON.parse(readFileSync(new URL('../src/data/guide.json', import.meta.url), 'utf8'));

test('exercises.json has 25 clean, non-boilerplate exercises with English names and Indonesian guidance', () => {
  assert.equal(exercises.length, 25);
  const ids = new Set();
  for (const ex of exercises) {
    assert.ok(ex.id && ex.name && ex.category && ex.difficulty);
    assert.ok(!ids.has(ex.id), `duplicate id ${ex.id}`);
    ids.add(ex.id);
    assert.ok(!/\((?:Dorong|Tarik|Dayung|Angkat|Papan)/i.test(ex.name), `non-English suffix in ${ex.name}`);
    assert.ok(!/^Strength exercise targeting/i.test(ex.description), `boilerplate desc in ${ex.id}`);
    assert.ok(Array.isArray(ex.instructions) && ex.instructions.length >= 3, ex.id);
    assert.ok(Array.isArray(ex.muscleRegions) && ex.muscleRegions.length >= 1, ex.id);
    assert.ok(Array.isArray(ex.formTips) && ex.formTips.length >= 2, `missing formTips on ${ex.id}`);
    assert.ok(ex.formTips.some((t) => t.type === 'common-mistake'), `missing common-mistake on ${ex.id}`);
  }
});

test('guide.json covers all 4 holistic health pillars and practical templates', () => {
  assert.deepEqual(
    guide.pillars.map((p) => p.id),
    ['body', 'food', 'mind', 'habits']
  );
  assert.ok(guide.templates.length >= 4);
});

test('filterExercises and SVG muscle regions map accurately', () => {
  assert.ok(filterExercises(exercises, { query: 'squat' }).length >= 2);
  assert.ok(filterExercises(exercises, { category: 'Push' }).length >= 4);
  assert.ok(filterExercises(exercises, { difficulty: 'Pemula' }).length >= 3);
  assert.ok(filterExercises(exercises, { muscle: 'chest' }).length >= 2);
  assert.equal(difficultyTone('Pemula'), 'pill-ok');
  assert.equal(difficultyTone('Menengah'), 'pill-warn');
  assert.equal(difficultyTone('Lanjutan'), 'pill-danger');
  for (const [id] of guideMuscleRegions) {
    assert.ok(exercisesForMuscle(exercises, id).length >= 1, `missing exercises for ${id}`);
  }
});

test('all 6 interactive health calculators return accurate values', () => {
  const tdee = calculateTdee({ sex: 'male', age: 26, weightKg: 72, heightCm: 172, activityFactor: 1.55 });
  assert.equal(tdee.bmr, 1670);
  assert.equal(tdee.tdee, 2589);
  assert.equal(tdee.proteinMin, 115);

  const rm = calculateOneRm(60, 8);
  assert.ok(rm.estimated > 74 && rm.estimated < 77);
  assert.equal(rm.table.length, 7);

  const pace = calculateRunningPace(5, 1800);
  assert.equal(pace.pace, '6:00 /km');
  assert.equal(pace.speedKmh, 10);

  const hr = calculateHrZones(26, 58);
  assert.equal(hr.maxHr, 190);
  assert.equal(hr.zones.length, 5);

  const bm = calculateBodyMetrics({ sex: 'male', heightCm: 172, weightKg: 75, waistCm: 84, neckCm: 38 });
  assert.equal(bm.whtr, 0.49);
  assert.ok(bm.bodyFat > 10 && bm.bodyFat < 25);

  const sleep = calculateSleepSchedule('05:30', 15, 9);
  assert.equal(sleep.cycles.length, 3);
  assert.equal(sleep.cycles[1].bedtime, '21:45');
  assert.equal(sleep.caffeineCutoff, '12:45');

  // Edge cases: TDEE cut never exceeds maintain, 1RM reps=1 & 36, female US Navy, WHtR bands, Karvonen & invalid inputs
  const smallTdee = calculateTdee({ sex: 'female', age: 25, weightKg: 35, heightCm: 140, activityFactor: 1.2 });
  assert.ok(smallTdee.cut <= smallTdee.tdee, `cut (${smallTdee.cut}) must not exceed tdee (${smallTdee.tdee})`);
  assert.equal(calculateOneRm(0, 5), null);
  assert.equal(calculateOneRm(100, 1).estimated, 100);
  const highRepRm = calculateOneRm(60, 36);
  assert.ok(highRepRm.estimated < 200, `1RM at 36 reps exploded: ${highRepRm.estimated}`);
  assert.equal(calculateRunningPace(0, 1800), null);
  assert.equal(calculateHrZones(26, null).method, 'Tanaka (% Max HR)');
  assert.equal(calculateBodyMetrics({ sex: 'female', heightCm: 160, weightKg: 55, waistCm: 70, neckCm: 32, hipCm: 95 }).whtr, 0.44);
  assert.equal(calculateBodyMetrics({ sex: 'male', heightCm: 170, weightKg: 95, waistCm: 105, neckCm: 40 }).whtrStatus, 'Risiko tinggi (≥ 0.60)');
  assert.equal(calculateBodyMetrics({ sex: 'male', heightCm: 170, weightKg: 80, waistCm: 90, neckCm: 38 }).whtrStatus, 'Perlu perhatian (0.50–0.59)');
  assert.equal(calculateBodyMetrics({ sex: 'male', heightCm: 175, weightKg: 60, waistCm: 65, neckCm: 38 }).whtrStatus, 'Sangat ramping (< 0.40)');
  assert.equal(calculateSleepSchedule('invalid'), null);
});
