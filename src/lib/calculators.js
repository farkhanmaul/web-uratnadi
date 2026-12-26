// Pure, evidence-based health & fitness calculator formulas (zero dependencies).

export function calculateTdee({ sex, age, weightKg, heightCm, activityFactor }) {
  // Mifflin-St Jeor equation
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161);
  const bmr = Math.round(base);
  const tdee = Math.round(bmr * activityFactor);
  return {
    bmr,
    tdee,
    cut: Math.min(tdee, Math.max(1200, tdee - 400)),
    maintain: tdee,
    leanBulk: tdee + 250,
    proteinMin: Math.round(weightKg * 1.6),
    proteinMax: Math.round(weightKg * 2.2),
    waterLiters: +(weightKg * 0.035).toFixed(1),
  };
}

export function calculateOneRm(weightKg, reps) {
  if (!(weightKg > 0) || !(reps >= 1)) return null;
  if (reps === 1) {
    const rm = Math.round(weightKg * 10) / 10;
    return { epley: rm, brzycki: rm, estimated: rm, table: buildLoadTable(rm) };
  }
  const epley = weightKg * (1 + reps / 30);
  const brzycki = reps <= 15 ? weightKg * (36 / (37 - reps)) : epley;
  const estimated = Math.round(((epley + brzycki) / 2) * 10) / 10;
  return {
    epley: Math.round(epley * 10) / 10,
    brzycki: Math.round(brzycki * 10) / 10,
    estimated,
    table: buildLoadTable(estimated),
  };
}

function buildLoadTable(oneRm) {
  return [
    { pct: 95, reps: '2 reps', load: +(oneRm * 0.95).toFixed(1), focus: 'Max strength' },
    { pct: 90, reps: '3–4 reps', load: +(oneRm * 0.9).toFixed(1), focus: 'Strength' },
    { pct: 85, reps: '5–6 reps', load: +(oneRm * 0.85).toFixed(1), focus: 'Strength / Power' },
    { pct: 80, reps: '7–8 reps', load: +(oneRm * 0.8).toFixed(1), focus: 'Strength–Hypertrophy' },
    { pct: 75, reps: '9–10 reps', load: +(oneRm * 0.75).toFixed(1), focus: 'Hypertrophy' },
    { pct: 70, reps: '11–12 reps', load: +(oneRm * 0.7).toFixed(1), focus: 'Hypertrophy / Volume' },
    { pct: 60, reps: '15+ reps', load: +(oneRm * 0.6).toFixed(1), focus: 'Endurance / Warm-up' },
  ];
}

export function formatPace(secPerKm) {
  const total = Math.round(secPerKm);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')} /km`;
}

export function formatClock(totalSeconds) {
  const sec = Math.round(totalSeconds);
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${m}:${String(s).padStart(2, '0')}`;
}

export function calculateRunningPace(distanceKm, totalSeconds) {
  if (!(distanceKm > 0) || !(totalSeconds > 0)) return null;
  const paceSecPerKm = totalSeconds / distanceKm;
  const speedKmh = +(distanceKm / (totalSeconds / 3600)).toFixed(2);
  // Riegel race prediction: T2 = T1 * (D2 / D1)^1.06
  const predict = (targetKm) => formatClock(totalSeconds * (targetKm / distanceKm) ** 1.06);
  return {
    pace: formatPace(paceSecPerKm),
    speedKmh,
    predictions: {
      '5K': predict(5),
      '10K': predict(10),
      'Half Marathon (21.1K)': predict(21.0975),
      'Marathon (42.2K)': predict(42.195),
    },
  };
}

export function calculateHrZones(age, restingHr = null) {
  // Tanaka formula (more accurate than 220-age for adults): 208 - 0.7 * age
  const maxHr = Math.round(208 - 0.7 * age);
  const useKarvonen = Number.isFinite(restingHr) && restingHr >= 35 && restingHr < maxHr - 30;
  const band = (lo, hi) =>
    useKarvonen
      ? [Math.round(restingHr + (maxHr - restingHr) * lo), Math.round(restingHr + (maxHr - restingHr) * hi)]
      : [Math.round(maxHr * lo), Math.round(maxHr * hi)];
  return {
    maxHr,
    method: useKarvonen ? 'Karvonen (Heart Rate Reserve)' : 'Tanaka (% Max HR)',
    zones: [
      { zone: 'Zone 1', name: 'Recovery', range: band(0.5, 0.6), note: 'Jalan santai, pemulihan aktif' },
      { zone: 'Zone 2', name: 'Aerobic Base', range: band(0.6, 0.7), note: 'Masih bisa ngobrol kalimat penuh — fondasi daya tahan' },
      { zone: 'Zone 3', name: 'Tempo', range: band(0.7, 0.8), note: 'Ritme sedang-cepat, napas teratur' },
      { zone: 'Zone 4', name: 'Threshold', range: band(0.8, 0.9), note: 'Pace balap 5K–10K, menantang' },
      { zone: 'Zone 5', name: 'VO₂ Max', range: band(0.9, 1.0), note: 'Interval pendek intensitas maksimal' },
    ],
  };
}

export function calculateBodyMetrics({ sex, heightCm, weightKg, waistCm, neckCm, hipCm = 0 }) {
  const heightM = heightCm / 100;
  const bmi = +(weightKg / (heightM * heightM)).toFixed(1);
  const whtr = +(waistCm / heightCm).toFixed(2);
  let whtrStatus = 'Ideal (< 0.50)';
  if (whtr >= 0.6) whtrStatus = 'Risiko tinggi (≥ 0.60)';
  else if (whtr >= 0.5) whtrStatus = 'Perlu perhatian (0.50–0.59)';
  else if (whtr < 0.4) whtrStatus = 'Sangat ramping (< 0.40)';

  // US Navy Body Fat % formula (metric log10)
  let bodyFat = null;
  if (sex === 'male' && waistCm > neckCm) {
    bodyFat = 495 / (1.0324 - 0.19077 * Math.log10(waistCm - neckCm) + 0.15456 * Math.log10(heightCm)) - 450;
  } else if (sex === 'female' && waistCm + hipCm > neckCm && hipCm > 0) {
    bodyFat = 495 / (1.29579 - 0.35004 * Math.log10(waistCm + hipCm - neckCm) + 0.221 * Math.log10(heightCm)) - 450;
  }
  const bf = bodyFat !== null && Number.isFinite(bodyFat) ? +Math.max(3, Math.min(55, bodyFat)).toFixed(1) : null;
  const leanMass = bf !== null ? +(weightKg * (1 - bf / 100)).toFixed(1) : null;
  const ffmi = leanMass !== null ? +(leanMass / (heightM * heightM)).toFixed(1) : null;
  return { bmi, whtr, whtrStatus, bodyFat: bf, leanMass, ffmi };
}

export function calculateSleepSchedule(wakeTimeHHMM, latencyMin = 15, caffeineHoursBefore = 9) {
  const [hStr, mStr] = String(wakeTimeHHMM).split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isInteger(h) || !Number.isInteger(m)) return null;
  const wakeMin = h * 60 + m;
  const fmt = (mins) => {
    const norm = ((mins % 1440) + 1440) % 1440;
    return `${String(Math.floor(norm / 60)).padStart(2, '0')}:${String(norm % 60).padStart(2, '0')}`;
  };
  const cycles = [6, 5, 4].map((n) => {
    const sleepMin = n * 90;
    const bedMin = wakeMin - sleepMin - latencyMin;
    return {
      cycles: n,
      hours: `${(sleepMin / 60).toFixed(1)} jam`,
      bedtime: fmt(bedMin),
      tag: n === 5 ? 'Optimal (7.5 jam)' : n === 6 ? 'Pemulihan penuh (9 jam)' : 'Minimal (6 jam)',
    };
  });
  const targetBed = wakeMin - 5 * 90 - latencyMin;
  return {
    wakeTime: fmt(wakeMin),
    cycles,
    caffeineCutoff: fmt(targetBed - caffeineHoursBefore * 60),
    windDownStart: fmt(targetBed - 45),
  };
}
