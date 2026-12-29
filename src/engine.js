let pendingBoard,
  board,
  undoStack = [],
  redoStack = [],
  queue = [],
  job = null,
  dirty = false,
  advanceAt = 0;
let batch = new Set(),
  multi = false;
const serial = () => ++data.serial;
// Crowd reactions share a real-time budget, independent of simulation speed.
if (sandbox) {
  const voices = [];
  for (const name of ['sob', 'gasp', 'hop', 'pant']) {
    const play = SND[name];
    if (play)
      SND[name] = function (...args) {
        const now = performance.now();
        while (voices.length && now - voices[0] > 240) voices.shift();
        if (!cfg.reactions || voices.length >= 2) return;
        voices.push(now);
        return play.apply(SND, args);
      };
  }
}
const selected = () => (multi ? G.pieces.filter((p) => batch.has(p.id)) : G.selected ? [G.selected] : []);
// Solver allowances belong to puzzle generation. Actual scissors follow live geometry.
function canSplit() {
  return G.pieces.some(
    (p) => !p.discarded && p.canCut && p.cells.length > 1 && (!p.pos || (sandbox && cfg.placed)),
  );
}
let landedPiece = null;
function binReady() {
  return sandbox && !G.rescue && G.mode === 'play' && isFull() && !G.cut && !job && !queue.length;
}
function clearedTray() {
  return binReady() && G.pieces.every((p) => p.pos);
}
function finishDiscard() {
  // updateGame still uses the falling mesh until the tick finishes.
  const p = landedPiece;
  landedPiece = null;
  if (!p || G.dropping !== p) return;
  remember('discard');
  G.dropping = null;
  p.drop = null;
  board.items = board.items.filter((t) => t.id !== p.record.id);
  board.roots = board.roots.filter((r) => board.items.some((t) => t.root === r.id));
  binKick(0.035);
  SND.thud?.(p);
  sync();
  persist();
  if (clearedTray() && cfg.progress) advanceAt = G.time + 1.3;
}
function stable() {
  return (
    G.mode === 'play' &&
    !G.hold &&
    !G.cut &&
    !G.dropping &&
    G.pieces.every((p) => ['rack', 'board'].includes(p.state))
  );
}
function available() {
  return !G.rescue && stable() && !job && !queue.length && !advanceAt;
}
function item(root, d, keys = d.c.map((_, i) => i), turn = 0) {
  return { id: serial(), root, d: copy(d), keys, turn, pos: null };
}
function add(b, d, initial = false) {
  const root = { id: serial(), d: copy(d), initial };
  b.roots.push(root);
  const it = item(root.id, d);
  b.items.push(it);
  return it;
}
function newBoard(round = 1) {
  const cast = createLevelCast(round),
    b = { n: cast.n, round, roots: [], items: [] };
  for (const q of cast.pieces) add(b, design(q.cells, palette[q.color], false), true);
  return b;
}
function startRun() {
  SND.stopImpacts();
  run = newRun(board.roots.map((r) => ({ cells: r.d.c, id: r.id })));
  undoStack = [];
  redoStack = [];
  advanceAt = 0;
  // The campaign's clearPuddles dries wet marks into persistent stains.
  // A fresh sandbox should discard both layers, including airborne drops.
  clearSceneParticles();
  for (const puddle of PUD) dropPuddle(puddle);
  PUD.length = 0;
  for (const stain of STAIN.list) {
    STAIN.group.remove(stain.mesh);
    stain.mesh.material.dispose();
  }
  STAIN.list.length = 0;
  saveStains();
  SMEAR.list.length = 0;
  drawSmears();
  saveSmears();
}
function persist() {
  if (sandbox) {
    data.board = board;
    data.run = run;
  }
  save();
}
function remember(kind) {
  undoStack.push({ b: copy(board), kind, event: serial() });
  if (undoStack.length > 32) undoStack.shift();
  redoStack = [];
}
function historyStep(back) {
  ok(available(), 'Finish the current action first');
  const src = back ? undoStack : redoStack,
    dst = back ? redoStack : undoStack;
  if (!src.length) return;
  const e = src.at(-1);
  ok(e.b.items.length <= cfg.max, 'Raise the character limit first');
  src.pop();
  if (back && e.kind === 'cut' && !e.counted) {
    award('undo', 1, true);
    e.counted = true;
  }
  dst.push({ ...e, b: board });
  board = e.b;
  sync();
  persist();
}
function sync(keep = null) {
  hideGuide();
  clearSelectionHalo();
  G.moves = [];
  G.hold = null;
  G.selected = null;
  batch.clear();
  multi = false;
  const old = new Map(G.pieces.map((p) => [p.record?.id, p]));
  for (const p of G.pieces) if (!board.items.some((it) => it.id === p.record?.id)) disposeModel(p);
  G.pieces = board.items.map((it) => {
    let p = old.get(it.id);
    if (!p) {
      const [w, h] = bounds(it.d.c);
      p = newPiece({
        cells: it.d.c,
        w,
        h,
        color: colorIndex(it.d.color),
        block: it.root,
        texSeed: it.root,
        canCut: it.d.c.length > 1,
      });
      if (it.slice) {
        const r = it.slice;
        p = binPieceFrom(r);
        p.discarded = false;
        p.canCut = p.cells.length > 1;
        p.block = it.root;
        p.cutAt = G.time - 30;
        skin(p, it.d.color);
      } else {
        if (it.anchored) anchorFromRoot(p, it, board);
        p.isPart = !!it.fragment;
        p.cutAt = G.time - 30;
        buildModel(p);
        dress(p, it.d);
      }
    }
    p.record = it;
    p.pos = it.pos && { ...it.pos };
    p.state = p.pos ? 'board' : 'rack';
    p.tw = null;
    p.heading = 0;
    p.m.root.visible = true;
    p.m.shadow.visible = true;
    if (it.id === keep) G.selected = p;
    return p;
  });
  G.rackOrder = G.pieces.slice();
  G.level = board.round;
  syncBinLoad();
  displayLevelLabels(G.level);
  if (G.spec?.L !== G.level) G.spec = levelSpec(G.level);
  if (G.N !== board.n) {
    G.N = board.n;
    buildBoard(G.N);
  }
  computeLayout(true);
  G.camT = 1;
  G.camTo = null;
  setCam(G.camGame);
  for (const p of G.pieces) {
    if (p.pos) {
      gridWorld(p, p.pos, p.wp);
      p.wp.y = 0;
      p.sc = BOARD.cs;
      p.placedAt = G.time - 2;
    } else {
      p.wp.copy(p.spot);
      p.sc = G.rackScale;
    }
    setMood(p, p.pos ? boardMood(p) : baseRackMood(p));
    // A discard can repack the tray after the animation tick. Publish the
    // new pose and raycast transforms together before the next pointer event.
    animatePiece(p, 0);
    p.m.root.updateMatrixWorld(true);
  }
  updateCount();
  controls();
  say();
  refresh();
}
function change(kind, fn, invalid = false) {
  ok(available(), 'Finish the current action first');
  const b = copy(board),
    keep = fn(b);
  ok(b.items.length <= cfg.max, 'Character limit reached');
  checkBoard(b, moods);
  remember(kind);
  board = b;
  if (invalid) run.valid = false;
  sync(keep);
  persist();
}
function spawn(d, custom = false) {
  validate(d, moods);
  change('spawn', (b) => add(b, transform(d)).id, true);
  stats.spawned++;
  award('peak', board.items.length);
  if (custom) creatorAwards(d);
  persist();
}
function operation(name) {
  const ps = selected(),
    ids = ps.map((p) => p.record.id),
    first = ps[0]?.record;
  ok(first, 'Select a piece first');
  const roots = new Set(ps.map((p) => p.record.root));
  const root = board.roots.find((r) => r.id === first.root);
  const family = board.items.filter((t) => t.root === first.root);
  if (name === 'Duplicate') {
    spawn(first.d);
    return;
  }
  if (name === 'Restore' || name === 'Glue') {
    ok(roots.size === 1, 'Select one family');
    const group = name === 'Glue' ? ps.map((p) => p.record) : family;
    ok(group.length > 1, 'Select at least two related fragments');
    const keys = group.flatMap((it) => it.keys).sort((a, b) => a - b);
    const full = keys.length === root.d.c.length;
    ok(full || name === 'Glue', 'Some cells were deleted. Undo the deletion first.');
    ok(M.connected(keys.map((i) => root.d.c[i])), 'These pieces do not share an original edge');
    change(name, (b) => {
      b.items = b.items.filter((t) => !group.some((g) => g.id === t.id));
      const d = full
        ? root.d
        : subset(
            root.d,
            keys,
            cfg.rule === 'Keep face' ? 'Keep face' : root.d.features ? 'Preserve' : 'Original',
          );
      const fresh = item(root.id, d, keys);
      if (!full && cfg.rule === 'Keep face' && !d.features) fresh.anchored = true;
      b.items.push(fresh);
      return fresh.id;
    });
    if (full) {
      stats.restored++;
      award('matter');
      if (group.every((it) => it.keys.length === 1)) award('heart');
      if (name === 'Glue') award('family');
      if (!run.pending.includes(root.id)) run.pending.push(root.id);
      if (run.initial.includes(root.id) && !run.restored.includes(root.id)) run.restored.push(root.id);
      if (
        run.valid &&
        run.initial.length &&
        run.initial.every(
          (k) =>
            run.restored.includes(k) &&
            board.items.some(
              (it) => it.root === k && it.keys.length === board.roots.find((r) => r.id === k).d.c.length,
            ),
        )
      )
        award('circle');
      persist();
    }
    return;
  }
  if (name === 'Delete') {
    change(
      name,
      (b) => {
        b.items = b.items.filter((it) => !ids.includes(it.id));
        b.roots = b.roots.filter((r) => b.items.some((it) => it.root === r.id));
      },
      true,
    );
    return;
  }
  change(name, (b) => {
    let id;
    for (const it of b.items.filter((q) => ids.includes(q.id))) {
      it.pos = null;
      if (name === 'Rotate') {
        ok(cfg.rotate, 'Rotation is off');
        it.d = transform(it.d, 'turn');
        delete it.slice;
        it.turn = (it.turn + 1) % 4;
        it.id = serial();
      }
      id = it.id;
    }
    return id;
  });
}
function reset(round = board.round) {
  ok(available(), 'Finish the current action first');
  const b = newBoard(round);
  ok(b.items.length <= cfg.max, 'Raise the character limit');
  board = b;
  startRun();
  sync();
  persist();
}
function cancel() {
  queue = [];
  if (job && G.cut?.mode !== 'anim') {
    if (G.cut) exitCutMode();
    job = null;
  }
  if (job) job.stop = true;
  refresh();
}
function schedule(list) {
  ok(available(), 'Finish the current action first');
  const pieces = list.filter((p) => p.canCut && (!p.pos || cfg.placed));
  ok(pieces.length, 'Choose a larger piece');
  ok(
    G.pieces.length + pieces.reduce((s, p) => s + p.cells.length - 1, 0) <= cfg.max,
    'Raise the character limit first',
  );
  queue = pieces.map((p) => [p]);
  G.selected = null;
  batch.clear();
  multi = false;
  refresh();
}
function stepAuto() {
  if (job && G.cut?.mode === 'aim' && G.cut.p.state === 'cutspot') {
    const p = G.cut.p,
      v = p.w >= p.h;
    startCutFx(p, { axis: v ? 'v' : 'h', k: Math.floor((v ? p.w : p.h) / 2), dir: 1 });
    return;
  }
  if (!stable()) return;
  if (job && (job.stop || job.list.every((p) => p.cells.length === 1))) {
    if (job.list.length > 1 && job.list.every((p) => p.cells.length === 1)) {
      award('auto', 1, true);
      persist();
    }
    job = null;
  }
  if (!job && queue.length) job = { list: queue.shift() };
  if (job) {
    const p = job.list.find((q) => q.cells.length > 1);
    if (!p || !G.pieces.includes(p) || !canSplit()) {
      cancel();
      return;
    }
    enterCutMode();
    if (!G.cut) {
      cancel();
      return;
    }
    chooseCutTarget(p);
    if (!G.cut?.p) {
      cancel();
      return;
    }
  }
  refresh();
}
const originalValid = api.valid;
Object.assign(api, {
  cfg,
  binReady,
  canSplit,
  landed(p) {
    landedPiece = p;
  },
  schedule,
  cancel,
  spawn,
  operation,
  historyStep,
  reset,
  persist,
  checkPreset,
  data,
  startLevel(frontier) {
    if (sandbox) return data.board?.round || 1;
    const choice = data.choice;
    if (choice?.frontier !== frontier || !int(choice.level, 1, levelLimit)) return frontier;
    G.replay = choice.level < frontier;
    return choice.level;
  },
  rememberChoice(level) {
    data.choice = { level, frontier: G.frontier };
    save();
  },
  forgetChoice() {
    if (data.choice) {
      delete data.choice;
      save();
    }
  },
  level() {
    if (!G.rescue) SND.stopImpacts();
    if (!sandbox && !G.rescue) run = newRun(G.pieces);
  },
  begin() {
    if (!sandbox) return;
    G.mode = 'play';
    document.body.classList.remove('cinema');
    board = pendingBoard || data.board || newBoard();
    pendingBoard = null;
    if (board === data.board) run = data.run;
    else startRun();
    if (legacyFaces)
      for (const it of board.items) {
        if (!it.fragment || it.slice) continue;
        const root = board.roots.find((r) => r.id === it.root);
        if (!root.d.features) {
          it.d.features = null;
          it.anchored = true;
        } else {
          let d = subset(root.d, it.keys, 'Keep face');
          for (let i = 0; i < it.turn; i++) d = transform(d, 'turn');
          it.d = d;
        }
      }
    sync();
    persist();
    resize();
    volume();
  },
  valid(p, seam) {
    if (!originalValid(p, seam)) return false;
    if (!sandbox) return true;
    if (G.pieces.length - 1 + partsFor(p.cells, seam.axis, seam.k).length > cfg.max) {
      toast('Character limit reached');
      return false;
    }
    remember('cut');
    return true;
  },
  parts(p, out) {
    api.conserve(p, out);
    if (!sandbox) {
      progressCut(p, out);
      save();
      return;
    }
    const r = p.record;
    const children = out.map((q) => {
      const indices = q.cells.map(([x, y]) =>
        p.cells.findIndex(([u, v]) => x + q.x0 === u && y + q.y0 === v),
      );
      const d = q.designAtCut || subset(r.d, indices, cfg.rule, cfg.regenFace, cfg.regenLimbs);
      q.record = item(
        r.root,
        d,
        indices.map((i) => r.keys[i]),
        r.turn,
      );
      q.record.fragment = true;
      if (q.keepWhole && !d.features) q.record.anchored = true;
      if (cfg.rule === 'Original') {
        q.record.slice = pieceRecord(q);
        if (!q.hasFace) q.record.d.features = [];
      }
      return q.record;
    });
    const at = board.items.findIndex((t) => t.id === r.id);
    board.items.splice(at, 1, ...children);
    checkBoard(board, moods);
    if (job) job.list.splice(job.list.indexOf(p), 1, ...out);
    progressCut(p, out);
  },
  finish(F) {
    if (!sandbox) return;
    for (const p of F.parts) {
      if (p.record.slice || p.keepWhole) continue;
      disposeModel(p);
      p.isPart = true;
      p.hasFace = true;
      p.faceSpec = null;
      buildModel(p);
      dress(p, p.record.d);
    }
    if (cfg.cleanup) clearPuddles();
    G.moves = [];
    persist();
    updateCount();
    refresh();
  },
  beforePlace(p, pos, h) {
    if (sandbox) remember('place');
    run.placed++;
    if (p.cells.length !== 1) run.only = false;
    if (sandbox) p.record.pos = { ...pos };
  },
  placed() {
    complete();
    if (sandbox) {
      G.moves = [];
      if (cfg.progress && clearedTray()) advanceAt = G.time + 1.3;
    }
    persist();
  },
  unplace(p) {
    if (sandbox) {
      remember('move');
      p.record.pos = null;
      persist();
    }
  },
  miss() {
    if (!G.rescue && run) {
      run.missed = true;
      persist();
    }
  },
  frame(dt) {
    if (G.mode === 'play' && !G.paused && !G.rescue && !document.hidden) {
      seconds += dt;
      if (!G.cut && G.pieces.length) {
        still += dt;
        if (still >= (data.progress.quiet || 0) + 1) {
          award('quiet', Math.floor(still));
          if (data.dates.quiet && !dirty) {
            dirty = true;
            persist();
          }
        }
      }
      if (sandbox) {
        if (landedPiece) finishDiscard();
        if (job || queue.length) stepAuto();
        if (advanceAt && G.time >= advanceAt && stable()) {
          advanceAt = 0;
          if (clearedTray() && cfg.progress) {
            try {
              reset(board.round + 1);
            } catch (e) {
              toast(e.message);
            }
          }
        }
        markSelection();
      }
    }
  },
  speed() {
    return sandbox && !G.rescue && G.mode === 'play' ? (job ? cfg.auto : cfg.rate) : 1;
  },
});
function volume() {
  SND.volume?.(cfg.volume / 100);
}
addEventListener('pagehide', () => {
  if (!G.cut && !G.hold && (!sandbox || board)) persist();
});
Object.defineProperties(api, { board: { get: () => board }, busy: { get: () => !!(job || queue.length) } });
if (location.search === '?qa')
  Object.assign(api, {
    testTick: tick,
    rebuild: sync,
    read: load,
    makeBody: (n) => design(M.random(n, 7)),
    single: (d, k) => subset(d, [k], 'Inherit'),
  });
