const m = require('../src/model.js')(),
  assert = require('node:assert/strict'),
  fs = require('fs'),
  vm = require('vm');
const html = fs.readFileSync('../upstream/index.html', 'utf8');
const section = (a, b) =>
  html.slice(html.indexOf('function ' + a + '('), html.indexOf('function ' + b + '('));
const split = vm.runInNewContext(
  [
    html.match(/const DIRS4 = .*?;/)[0],
    section('normCells', 'partition'),
    section('splitBySeam', 'solverUnit'),
    'partsFor',
  ].join('\n'),
);
let count = 0;
for (let i = 0; i < 125; i++) {
  const root = m.design(m.random((i % 100) + 1, i + 12));
  assert.deepEqual(m.transform(m.transform(root, 'mirror'), 'mirror'), root);
  let q = [root];
  for (const d of q) {
    m.validate(d, []);
    if (d.c.length === 1) continue;
    const [w, h] = m.bounds(d.c),
      v = w > 1 && (h === 1 || count % 2 === 0);
    const children = split(d.c, v ? 'v' : 'h', 1 + (count % ((v ? w : h) - 1))),
      tokens = [];
    for (const c of children) {
      const ids = Array.from(c.cells, ([x, y]) =>
        d.c.findIndex(([u, z]) => u === x + c.x0 && z === y + c.y0),
      );
      tokens.push(...ids);
      for (const rule of ['Original', 'Inherit', 'Preserve', 'Regenerate']) {
        const t = m.subset(d, ids, rule);
        m.validate(t, []);
        if (rule === 'Preserve') q.push(t);
      }
    }
    count++;
    assert.equal(tokens.length, d.c.length);
    assert.equal(new Set(tokens).size, tokens.length);
    assert(!tokens.includes(-1));
  }
  assert.equal(q.filter((d) => d.c.length === 1).length, root.c.length);
}
for (const c of [
  [],
  [
    [0, 0],
    [0, 0],
  ],
  [
    [0, 0],
    [2, 0],
  ],
  [
    [0, 0],
    [1, 0.5],
  ],
  [[12, 1]],
])
  assert.throws(() => m.validate(m.design(c, undefined, false), []));
console.log({ count });
