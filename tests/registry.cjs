const fs = require('fs'),
  assert = require('node:assert/strict');
const store = new Map();
const factory = new Function(
  'MOODS',
  'PALETTE',
  'localStorage',
  'toast',
  'SND',
  'workshopModel',
  fs.readFileSync('src/records.js', 'utf8') +
    '\nreturn {registry,data,award,creatorAwards,checkRecord,pack,load,save}',
);
const make = () =>
  factory(
    {},
    [],
    { getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v) },
    () => {},
    {},
    require('../src/model.js'),
  );
const { registry, data, award, checkRecord, creatorAwards, save } = make();
assert.equal(new Set(registry.map((r) => r.id)).size, 24);
assert.equal(registry.at(-1).goal, registry.length - 1);
const body = require('../src/model.js')().design([[0, 0]]);
body.features = body.features.concat(body.features.map((f) => ({ ...f, g: 1, s: 2 })));
creatorAwards(body);
for (const k of ['legs', 'arms', 'identity', 'creator']) assert.ok(data.dates[k]);
creatorAwards({ ...body, features: [] });
assert.ok(data.dates.bare);
for (const a of registry.slice(0, -1)) {
  if (data.dates[a.id]) continue;
  assert(!data.dates.all);
  award(a.id, a.goal - 1);
  assert(!data.dates[a.id]);
  award(a.id, a.goal);
  const date = data.dates[a.id];
  assert.ok(date);
  award(a.id, 1, true);
  assert.equal(data.dates[a.id], date);
}
assert(data.dates.all);
save();
assert.deepEqual(make().data, data);
const legacy = structuredClone(data);
delete legacy.settings.natural;
assert.equal(checkRecord(legacy).settings.natural, true);
legacy.settings.natural = 'true';
assert.throws(() => checkRecord(legacy));
const bad = structuredClone(data);
bad.progress.all = 0;
assert.throws(() => checkRecord(bad));
console.log(
  '24 unique IDs, thresholds, completion, creator events, duplicate calls and persistence verified',
);
