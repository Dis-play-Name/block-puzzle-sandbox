function workshopModel() {
  const copy = structuredClone,
    ok = (v, s = 'Invalid data') => {
      if (!v) throw Error(s);
    };
  const int = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
  const range = (n, a, b) => Number.isFinite(n) && n >= a && n <= b;
  const dir = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  const bounds = (c) => [Math.max(...c.map((t) => t[0])) + 1, Math.max(...c.map((t) => t[1])) + 1];
  function connected(c) {
    if (!c.length) return false;
    const left = new Set(c.map(String)),
      q = [c[0]];
    left.delete(String(q[0]));
    for (const [x, y] of q)
      for (const [u, v] of dir) if (left.delete([x + u, y + v].join())) q.push([x + u, y + v]);
    return !left.size;
  }
  const kinds = ['Left eye', 'Right eye', 'Mouth', 'Left arm', 'Right arm', 'Left leg', 'Right leg'];
  function standard(c) {
    const [w, h] = bounds(c),
      near = (cx, cy) =>
        [...c].sort(([x, y], [u, v]) => Math.hypot(x - cx, y - cy) - Math.hypot(u - cx, v - cy))[0];
    const mid = near(
      (w - 1 + Math.min(...c.map((t) => t[0]))) / 2,
      (h - 1 + Math.min(...c.map((t) => t[1]))) / 2,
    );
    return kinds.map((_, k) => {
      const s = k % 2 ? -1 : 1;
      const [x, y] = k < 3 ? mid : near(s < 0 ? 0 : w - 1, k > 4 ? h - 1 : mid[1]);
      return {
        k,
        x,
        y,
        u: [-0.18, 0.18, 0, -0.35, 0.35, -0.23, 0.23][k],
        v: [-0.06, -0.06, 0.18, 0.04, 0.04, 0.32, 0.32][k],
        a: 0,
        s: 1,
        g: 0,
      };
    });
  }
  function design(c, color = '#ff9a2e', custom = true) {
    return { c, color, features: custom ? standard(c) : null, mood: 'auto' };
  }
  function validate(d, moods) {
    ok(d && Array.isArray(d.c) && int(d.c.length, 1, 100), 'Choose 1 to 100 cells');
    const c = d.c;
    ok(
      c.every((t) => Array.isArray(t) && t.length === 2 && t.every((n) => int(n, 0, 11))) &&
        new Set(c.map(String)).size === c.length,
      'Invalid or duplicate cell',
    );
    ok(connected(c), 'Connect the cells along their edges');
    ok(typeof d.color === 'string' && /^#[0-9a-f]{6}$/i.test(d.color), 'Invalid color');
    ok(d.mood === 'auto' || moods.includes(d.mood), 'Unknown expression');
    if (d.features !== null) {
      ok(Array.isArray(d.features) && d.features.length <= 24, 'Limit of 24 features');
      for (const f of d.features)
        ok(
          f &&
            int(f.k, 0, 6) &&
            int(f.g, 0, 7) &&
            range(f.u, -0.4, 0.4) &&
            range(f.v, -0.4, 0.4) &&
            range(f.a, -360, 360) &&
            range(f.s, 0.4, 2) &&
            int(f.x, 0, 11) &&
            int(f.y, 0, 11) &&
            c.some(([x, y]) => x === f.x && y === f.y),
          'Place every attachment on a body cell',
        );
    }
    return d;
  }
  function transform(d, op = 'trim') {
    const t = copy(d),
      [w, h] = bounds(t.c),
      mx = Math.min(...t.c.map((c) => c[0])),
      my = Math.min(...t.c.map((c) => c[1]));
    const map = (x, y) =>
      op === 'mirror' ? [w - 1 - x, y] : op === 'turn' ? [h - 1 - y, x] : [x - mx, y - my];
    t.c = t.c.map(([x, y]) => map(x, y));
    for (const f of t.features || []) {
      [f.x, f.y] = map(f.x, f.y);
      if (op === 'mirror') {
        f.u = -f.u;
        f.a = -f.a;
        f.k = [1, 0, 2, 4, 3, 6, 5][f.k];
      }
      if (op === 'turn') {
        [f.u, f.v] = [-f.v, f.u];
        f.a = (f.a + 450) % 360;
      }
    }
    return t;
  }
  function subset(d, indices, rule = 'Preserve', face = true, limbs = true) {
    const c = indices.map((i) => d.c[i]),
      keys = new Set(c.map(String));
    const t = design(c, d.color, false);
    t.mood = d.mood;
    if (rule === 'Keep face' && d.features) {
      t.features = [];
      for (const f of d.features) {
        const anchor = f.k < 3 ? d.features.find((a) => a.k < 3 && a.g === f.g) : f;
        if (!keys.has([anchor.x, anchor.y].join())) continue;
        if (keys.has([f.x, f.y].join())) t.features.push(f);
        else t.features.push({ ...f, x: anchor.x, y: anchor.y });
      }
    } else if (rule === 'Preserve' || rule === 'Regenerate') {
      t.features = (d.features || standard(d.c)).filter((f) => keys.has([f.x, f.y].join()));
      if (rule === 'Regenerate')
        for (const f of standard(c))
          if ((f.k < 3 ? face : limbs) && !t.features.some((g) => g.k === f.k)) t.features.push(f);
    } else if (rule === 'Inherit') t.features = standard(c);
    return transform(t);
  }
  function checkBoard(b, moods) {
    ok(
      int(b.n, 2, 12) &&
        Array.isArray(b.items) &&
        b.items.length <= 500 &&
        Array.isArray(b.roots) &&
        b.roots.length <= 500 &&
        int(b.round, 1, 9999999),
    );
    const ids = new Set(),
      owners = new Set(),
      spots = new Set(),
      roots = new Map();
    for (const r of b.roots) {
      ok(int(r.id, 1, 1e9) && !roots.has(r.id));
      validate(r.d, moods);
      roots.set(r.id, r);
    }
    let area = 0;
    for (const it of b.items) {
      const root = roots.get(it.root);
      ok(int(it.id, 1, 1e9) && !ids.has(it.id) && root && int(it.turn, 0, 3));
      ids.add(it.id);
      validate(it.d, moods);
      ok(Array.isArray(it.keys) && it.keys.length === it.d.c.length);
      let expected = design(
        it.keys.map((k) => {
          const id = it.root + ':' + k;
          ok(int(k, 0, root.d.c.length - 1) && !owners.has(id));
          owners.add(id);
          return root.d.c[k];
        }),
        root.d.color,
        false,
      );
      expected = transform(expected);
      for (let j = 0; j < it.turn; j++) expected = transform(expected, 'turn');
      ok(String(expected.c) === String(it.d.c), 'Invalid ancestry');
      area += it.keys.length;
      if (it.pos !== null)
        for (const [x, y] of it.d.c) {
          ok(int(it.pos.x, 0, b.n - 1) && int(it.pos.y, 0, b.n - 1));
          const u = it.pos.x + x,
            v = it.pos.y + y,
            k = u + ',' + v;
          ok(u < b.n && v < b.n && !spots.has(k), 'The piece does not fit');
          spots.add(k);
        }
    }
    ok(area <= 1500, 'Limit of 1500 cells');
    return b;
  }
  function random(size, seed) {
    let n = seed >>> 0;
    const r = (limit) => {
      n = (Math.imul(1664525, n) + 1013904223) >>> 0;
      return Math.floor((n / 4294967296) * limit);
    };
    const c = [[5, 5]],
      seen = new Set(['5,5']);
    while (c.length < size) {
      const edge = [];
      for (const [x, y] of c)
        for (const [u, v] of dir)
          if (int(x + u, 0, 9) && int(y + v, 0, 9) && !seen.has([x + u, y + v].join()))
            edge.push([x + u, y + v]);
      ok(edge.length);
      const p = edge[r(edge.length)];
      c.push(p);
      seen.add(p.join());
    }
    return transform(design(c, undefined, false)).c;
  }
  return {
    copy,
    ok,
    int,
    range,
    bounds,
    connected,
    kinds,
    standard,
    design,
    validate,
    transform,
    subset,
    checkBoard,
    random,
  };
}
if (typeof module === 'object' && module.exports) module.exports = workshopModel;
