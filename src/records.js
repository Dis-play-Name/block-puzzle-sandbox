const M = workshopModel(),
  { copy, ok, int, range, bounds, design, standard, validate, transform, subset, checkBoard } = M;
const moods = Object.keys(MOODS),
  palette = PALETTE.slice(),
  key = 'workshop.v1';
const registry = [
  ['atom', 'Atomic', 'Reduce every block to single cells in one puzzle.'],
  ['one', 'One at a Time', 'Fill a puzzle using only single cells.'],
  ['five', 'Overqualified', 'Solve five puzzles with single cells.', 5],
  ['cuts', 'Industrial Scale', 'Make 1,000 cuts.', 1000],
  ['auto', 'Assembly Line', 'Automatically divide 100 selected pieces into cells.', 100],
  ['peak', 'Population Crisis', 'Have 100 active characters at once.', 100],
  ['creator', 'The Creator', 'Spawn a custom character.'],
  ['identity', 'Identity Crisis', 'Create two complete faces.'],
  ['arms', 'All Thumbs', 'Create at least four arms.'],
  ['bare', 'Faceless', 'Create a character with no eyes or mouth.'],
  ['legs', 'Long Legs', 'Extend a leg to maximum length.'],
  ['undo', 'Reconsideration', 'Undo 100 cuts.', 100],
  ['circle', 'Full Circle', 'Split and reconstruct every starting block in one puzzle.'],
  ['matter', 'Conservation of Matter', 'Reassemble a whole cut block without losing a cell.'],
  ['heart', 'Change of Heart', 'Restore a character from individual cells.'],
  ['hundred', 'Overengineering', 'Solve a puzzle after at least 100 cuts.'],
  ['minimal', 'Minimalist', 'Complete a puzzle without cutting.'],
  ['perfect', 'Perfect Fit', 'Solve a puzzle with no rejected board drops.'],
  ['pixels', 'Pixel Artist', 'Spawn a custom body with 100 cells.'],
  ['family', 'Family Reunion', 'Glue all pieces of one family together.'],
  ['quiet', 'An Ordinary Day', 'Play for ten continuous minutes without cutting.', 600],
  ['why', 'Why?', 'Restore and recut the same body 50 times.', 50],
  ['wins', 'Veteran', 'Complete 25 puzzles.', 25],
  ['all', 'Completionist', 'Unlock all other achievements.', 23],
].map(([id, name, desc, goal = 1], i) => ({ id, name, desc, goal, i }));
const defaults = {
  rule: 'Keep face',
  regenFace: true,
  regenLimbs: true,
  placed: true,
  rotate: true,
  progress: false,
  strict: true,
  rate: 1,
  auto: 4,
  reactions: true,
  frequency: 1,
  volume: 80,
  cleanup: true,
  max: 250,
  quality: 1,
  seed: 42,
  size: 5,
  tray: 12,
  natural: true,
  notify: true,
  chime: false,
};
const numbers = {
  rate: [0.5, 3],
  auto: [1, 10],
  frequency: [0, 2],
  volume: [0, 100],
  max: [5, 500],
  quality: [0.5, 2],
  seed: [0, 2147483647],
  size: [1, 100],
  tray: [5, 40],
};
const blank = () => ({
  v: 1,
  settings: { ...defaults },
  presets: [],
  stats: { cuts: 0, parts: 0, restored: 0, spawned: 0 },
  progress: {},
  dates: {},
  board: null,
  serial: 0,
});
function checkPreset(v) {
  ok(
    v && v.v === 1 && typeof v.name === 'string' && v.name.trim() && v.name.length <= 36,
    'Invalid preset name or version',
  );
  validate(v.body, moods);
  ok(Array.isArray(v.body.features), 'Invalid attachments');
  const { c, color, features, mood } = v.body;
  const body = {
    c,
    color,
    mood,
    features: features.map(({ k, x, y, u, v, a, s, g }) => ({ k, x, y, u, v, a, s, g })),
  };
  return { name: v.name, v: 1, body: transform(body) };
}
function checkRecord(a) {
  ok(a?.v === 1 && int(a.serial, 0, 1e9));
  if (!Object.hasOwn(a.settings, 'natural')) a.settings.natural = true;
  for (const [k, v] of Object.entries(defaults)) {
    const t = a.settings[k];
    if (typeof v === 'boolean') ok(typeof t === 'boolean');
    else if (k === 'rule') ok(['Keep face', 'Inherit', 'Original', 'Preserve', 'Regenerate'].includes(t));
    else
      ok(range(t, ...numbers[k]) && (!['size', 'seed', 'max', 'tray'].includes(k) || Number.isInteger(t)));
  }
  ok(Array.isArray(a.presets) && a.presets.length <= 40);
  a.presets = a.presets.map(checkPreset);
  for (const k of Object.keys(blank().stats)) ok(int(a.stats[k], 0, 1e9));
  for (const { id, goal } of registry) {
    const n = a.progress[id] ?? 0;
    ok(int(n, 0, goal));
    ok(n === goal ? int(a.dates[id], 1, Date.now() + 86400000) : !a.dates[id]);
  }
  ok((a.progress.all || 0) === registry.slice(0, -1).filter((x) => a.dates[x.id]).length);
  if (a.board) {
    checkBoard(a.board, moods);
    for (const it of a.board.items)
      if (it.slice) {
        const r = it.slice;
        validate(design(r.cells, palette[r.color], false), moods);
        const [w, h] = bounds(r.cells);
        ok(
          w === r.w &&
            h === r.h &&
            int(r.color, 0, 11) &&
            int(r.ts, 0, 1e9) &&
            ['h', 'v'].includes(r.axis) &&
            int(r.ck, 1, (r.axis === 'v' ? w : h) - 1) &&
            int(r.idx, 0, 99),
        );
        const parts = partsFor(r.cells, r.axis, r.ck);
        ok(JSON.stringify(parts[r.idx]?.cells) === JSON.stringify(it.d.c));
      }
    ok(
      a.board.items.length <= a.settings.max &&
        a.board.items.every((p) => p.id <= a.serial) &&
        a.board.roots.every((r) => r.id <= a.serial),
    );
    checkRun(a.run);
  }
  return a;
}
function checkRun(r) {
  for (const k of ['won', 'only', 'valid', 'missed']) ok(typeof r[k] === 'boolean');
  for (const k of ['placed', 'cuts', 'startArea']) ok(int(r[k], 0, 1e9));
  for (const k of ['initial', 'restored', 'pending'])
    ok(Array.isArray(r[k]) && r[k].length <= 500 && r[k].every((n) => int(n, 1, 1e9)));
  ok(Object.values(r.cycles).every((n) => int(n, 0, 1e9)));
}
function pack(value) {
  const data = JSON.stringify(value);
  let h = 2166136261;
  for (let i = 0; i < data.length; i++) h = Math.imul(h ^ data.charCodeAt(i), 16777619);
  return h + '|' + data;
}
let recovery = '',
  lastGood = '',
  readOnly = false;
function load() {
  let seen = false;
  for (const suffix of ['', '.previous']) {
    try {
      const raw = localStorage.getItem(key + suffix);
      if (!raw) continue;
      seen = true;
      ok(raw.length < 1900000);
      const parsed = JSON.parse(raw.slice(raw.indexOf('|') + 1));
      if (parsed?.v > 1) readOnly = true;
      ok(pack(parsed) === raw);
      const a = checkRecord(parsed);
      lastGood = raw;
      if (suffix) recovery = 'Recovered the previous save';
      return a;
    } catch {
      seen = true;
    }
  }
  if (seen) recovery = 'Save unreadable. Starting a fresh session.';
  return blank();
}
const data = load(),
  cfg = data.settings,
  stats = data.stats;
const legacyFaces = !data.faceVersion && cfg.rule === 'Inherit';
if (legacyFaces) cfg.rule = 'Keep face';
data.faceVersion = 1;
let run,
  seconds = 0,
  still = 0;
function save() {
  if (readOnly) {
    toast('Newer save found. Changes are temporary.');
    return;
  }
  try {
    const raw = pack(data);
    ok(raw.length < 1900000);
    if (lastGood && lastGood !== raw) localStorage.setItem(key + '.previous', lastGood);
    localStorage.setItem(key, raw);
    lastGood = raw;
  } catch {
    toast('Storage full or unavailable. Keep this tab open.');
  }
}
function award(id, value = 1, add = false) {
  const entry = registry.find((a) => a.id === id);
  if (!entry || data.dates[id]) return;
  const prev = data.progress[id] || 0;
  data.progress[id] = Math.min(entry.goal, Math.max(prev, add ? prev + value : value));
  if (data.progress[id] < entry.goal) return;
  data.dates[id] = Date.now();
  if (cfg.notify) toast(entry.name, true);
  if (cfg.chime && SND.on) SND.ui();
  if (id !== 'all') award('all', registry.slice(0, -1).filter((a) => data.dates[a.id]).length);
}
function newRun(list) {
  return {
    won: false,
    only: true,
    valid: true,
    missed: false,
    placed: 0,
    cuts: 0,
    startArea: list.reduce((a, p) => a + p.cells.length, 0),
    initial: list.filter((p) => p.cells.length > 1).map((p) => p.id),
    restored: [],
    pending: [],
    cycles: {},
  };
}
function progressCut(parent, out) {
  still = 0;
  stats.cuts++;
  stats.parts += out.length;
  run.cuts++;
  award('cuts', stats.cuts);
  award('peak', live().length);
  const id = parent.record?.root;
  if (id && run.pending.includes(id)) {
    run.pending = run.pending.filter((k) => k !== id);
    award('why', (run.cycles[id] = (run.cycles[id] || 0) + 1));
  }
  if (
    run.valid &&
    run.initial.length &&
    live().length === run.startArea &&
    live().every((p) => p.cells.length === 1)
  )
    award('atom');
}
function complete() {
  const ps = live().filter((p) => p.pos);
  if (
    run.won ||
    !run.valid ||
    !run.placed ||
    G.N < 2 ||
    !isFull() ||
    !ps.length ||
    !ps.every((p) => p.state === 'board' && fits(p, p.pos.x, p.pos.y)) ||
    occupied().size !== G.N * G.N
  )
    return;
  run.won = true;
  award('wins', 1, true);
  if (run.only && run.placed >= G.N * G.N && ps.every((p) => p.cells.length === 1)) {
    award('one');
    award('five', 1, true);
  }
  if (!run.cuts) award('minimal');
  if (!run.missed) award('perfect');
  if (run.cuts >= 100) award('hundred');
}
function creatorAwards(d) {
  const f = d.features;
  if (!f) return;
  award('creator');
  if (d.c.length === 100) award('pixels');
  if (!f.some((t) => t.k < 3)) award('bare');
  if (f.filter((t) => t.k === 3 || t.k === 4).length >= 4) award('arms');
  if (f.some((t) => t.k >= 5 && t.s === 2)) award('legs');
  if (
    new Set(
      f.filter((t) => [0, 1, 2].every((k) => f.some((q) => q.g === t.g && q.k === k))).map((t) => t.g),
    ).size >= 2
  )
    award('identity');
}
