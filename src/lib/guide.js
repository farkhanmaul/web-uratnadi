export const NUTRITION_LABELS = Object.freeze({
  'pre-workout': 'Pre-Workout',
  'post-workout': 'Post-Workout',
  hydration: 'Hydration',
  supplements: 'Supplements',
  general: 'General',
});

export function normalizeQuery(q) {
  return String(q || '').trim().toLowerCase();
}

export function filterExercises(exercises, { query = '', category = '', difficulty = '' } = {}) {
  const q = normalizeQuery(query);
  return (exercises || []).filter((ex) => {
    if (category && ex.category !== category) return false;
    if (difficulty && ex.difficulty !== difficulty) return false;
    if (!q) return true;
    const hay = [
      ex.name,
      ex.category,
      ex.description,
      ...(ex.primaryMuscles || []),
      ...(ex.secondaryMuscles || []),
      ...(ex.equipment || []),
      ...(ex.variations || []),
    ]
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });
}

export function filterPrograms(programs, { query = '', category = '', difficulty = '' } = {}) {
  const q = normalizeQuery(query);
  return (programs || []).filter((prog) => {
    if (category && prog.category !== category) return false;
    if (difficulty && prog.difficulty !== difficulty) return false;
    if (!q) return true;
    const workoutText = (prog.workouts || []).flatMap((w) => [
      w.name,
      w.type,
      ...(w.exercises || []).map((e) => e.name),
    ]);
    const hay = [
      prog.name,
      prog.category,
      prog.description,
      ...(prog.objectives || []),
      ...(prog.equipment || []),
      ...workoutText,
    ]
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });
}

export function filterNutritionTips(tips, { query = '', category = '' } = {}) {
  const q = normalizeQuery(query);
  return (tips || []).filter((tip) => {
    if (category && tip.category !== category) return false;
    if (!q) return true;
    const hay = [tip.title, tip.description, tip.category, tip.timing || ''].join(' ').toLowerCase();
    return hay.includes(q);
  });
}

export function formatWorkoutExercise(ex) {
  const parts = [];
  if (ex.sets) parts.push(`${ex.sets} set`);
  if (ex.reps) parts.push(`${ex.reps} rep`);
  if (ex.distance) parts.push(ex.distance);
  if (ex.duration) parts.push(ex.duration);
  if (ex.weight) parts.push(ex.weight);
  if (ex.rest) parts.push(`istirahat ${ex.rest}`);
  const detail = parts.length ? ` — ${parts.join(' · ')}` : '';
  const note = ex.notes ? ` (${ex.notes})` : '';
  return `${ex.name}${detail}${note}`;
}

export function difficultyTone(level) {
  if (level === 'Pemula' || level === 'Beginner') return 'pill-ok';
  if (level === 'Menengah' || level === 'Intermediate') return 'pill-warn';
  if (level === 'Lanjutan' || level === 'Advanced') return 'pill-danger';
  return '';
}

// Map muscle regions in the interactive SVG Muscle Explorer to exercise text
export const guideMuscleRegions = [
  ['chest', 'Chest', /\b(?:dada|chest|pectoral|bench|push-?up|dip)\b/i],
  ['shoulders', 'Shoulders', /\b(?:bahu|deltoid|shoulder|overhead press|lateral raise|handstand|thruster|clean|snatch)\b/i],
  ['back', 'Back', /\b(?:punggung|lat|trapez|rhomboid|pull-?up|row|deadlift|muscle-?up|clean|snatch)\b/i],
  ['arms', 'Arms', /\b(?:bicep|tricep|bisep|trisep|lengan|forearm|curl|dip|carry)\b/i],
  ['core', 'Core', /\b(?:core|perut|abdom|oblique|plank|bear crawl|mountain climber|carry|burpee)\b/i],
  ['quads', 'Quads', /\b(?:quad|paha depan|squat|lunge|wall ball|thruster|sled push|burpee)\b/i],
  ['posterior', 'Glutes & Hamstrings', /\b(?:glute|hamstring|bokong|paha belakang|deadlift|romanian|squat|lunge|sled)\b/i],
  ['calves', 'Calves', /\b(?:betis|calf|calves|sled|burpee|clean|snatch)\b/i],
];

export function exercisesForMuscle(exercises, regionId) {
  const entry = guideMuscleRegions.find(([id]) => id === regionId);
  if (!entry) return [];
  const [, , regex] = entry;
  return (exercises || []).filter((ex) => {
    const text = [ex.name, ...(ex.primaryMuscles || []), ...(ex.secondaryMuscles || [])].join(' ');
    return regex.test(text);
  });
}

export const svgBodySilhouette =
  'M86 15 Q99 6 114 15 L119 30 L111 47 L90 47 L81 30Z M78 130 L122 130 L130 156 L100 163 L70 156Z M72 264 L82 265 L90 278 L66 278Z M128 264 L118 265 L110 278 L134 278Z';

export const svgMuscleShapes = {
  shared: [
    ['shoulders', 'M69 63 Q54 69 57 88 L71 91 L79 72Z M131 63 Q146 69 143 88 L129 91 L121 72Z'],
    ['arms', 'M58 87 L71 89 L70 119 L62 138 L49 136 L51 109Z M142 87 L129 89 L130 119 L138 138 L151 136 L149 109Z M49 132 L62 135 L53 167 L45 170 L42 163Z M151 132 L138 135 L147 167 L155 170 L158 163Z'],
    ['calves', 'M71 208 L91 212 L90 242 L83 267 L72 267 L67 239Z M129 208 L109 212 L110 242 L117 267 L128 267 L133 239Z'],
  ],
  front: [
    ['back', 'M85 49 L94 43 L106 43 L115 49 L110 60 L90 60Z'],
    ['chest', 'M73 64 Q89 57 99 66 L100 88 Q87 97 71 88Z M127 64 Q111 57 101 66 L100 88 Q113 97 129 88Z'],
    ['core', 'M72 92 Q100 103 128 92 L123 121 L114 143 L86 143 L77 121Z'],
    ['quads', 'M73 142 L100 153 L91 213 L68 213 L64 178Z M127 142 L100 153 L109 213 L132 213 L136 178Z'],
  ],
  back: [
    ['back', 'M77 64 L94 48 L106 48 L123 64 L113 74 L100 69 L87 74Z M79 70 L99 73 L121 70 L125 83 L112 92 L88 92 L75 83Z M87 93 L113 93 L109 112 L101 121 L91 112Z M71 87 L86 89 L92 119 L86 133 L77 116Z M129 87 L114 89 L108 119 L114 133 L123 116Z'],
    ['shoulders', 'M73 65 Q58 65 58 82 L70 92 L78 78Z M127 65 Q142 65 142 82 L130 92 L122 78Z'],
    ['posterior', 'M77 128 L91 134 L79 148 L69 156 L70 141Z M123 128 L109 134 L121 148 L131 156 L130 141Z M91 135 Q100 138 100 157 Q85 173 72 160 L79 147Z M109 135 Q100 138 100 157 Q115 173 128 160 L121 147Z M71 165 Q86 172 99 159 L91 211 L69 212 L65 179Z M129 165 Q114 172 101 159 L109 211 L131 212 L135 179Z'],
  ],
};
