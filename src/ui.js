const el = (tag, parent, text, cls) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) caption(e, text);
  if (parent) parent.append(e);
  return e;
};
const row = (p) => el('div', p, undefined, 'row');
const button = (p, s, fn, hot = false) => {
  const b = el('button', p, s, hot ? 'hot' : '');
  b.type = 'button';
  b.onclick = () => {
    try {
      fn(b);
    } catch (e) {
      toast(e.message);
    }
  };
  return b;
};
function select(p, list, current, fn, name) {
  const e = el('select', p);
  e.setAttribute('aria-label', tr(name));
  list.forEach((v) => (el('option', e, v).value = v));
  e.value = current;
  e.onchange = () => fn(e.value);
  return e;
}
function field(p, label, literal = false) {
  const l = el('label', p, undefined, 'field');
  if (literal) el('span', l).textContent = label;
  else el('span', l, label);
  return l;
}
function numeric(p, label, v, min, max, step, fn, type = 'range') {
  const l = field(p, label),
    e = el('input', l);
  e.type = type;
  e.min = min;
  e.max = max;
  e.step = step;
  e.value = v;
  e.setAttribute('aria-label', tr(label));
  const o = type === 'range' ? el('output', l, v) : null;
  e[type === 'range' ? 'oninput' : 'onchange'] = () => {
    if (!e.checkValidity() || !e.value) {
      e.value = v;
      return;
    }
    v = +e.value;
    if (o) o.textContent = v;
    fn(v);
  };
  return e;
}
function toggle(p, k, label) {
  const e = el('input', field(p, label));
  e.type = 'checkbox';
  e.checked = cfg[k];
  e.onchange = () => {
    cfg[k] = e.checked;
    save();
  };
}
const modal = el('dialog', document.body, undefined, 'studio');
modal.id = 'sheet';
const notice = el('div', document.body, undefined, 'studio');
notice.id = 'notice';
notice.hidden = true;
notice.role = 'status';
let timeout, wasPaused, backFocus;
const alerts = [];
function toast(s, prize = false) {
  if (prize && !notice.hidden) {
    if (alerts.length < 5) alerts.push(s);
    return;
  }
  (modal.open ? modal : document.body).append(notice);
  notice.hidden = false;
  notice.textContent = (prize ? tr('Unlocked · ') : '') + tr(s);
  clearTimeout(timeout);
  timeout = setTimeout(() => {
    notice.hidden = true;
    if (alerts.length) toast(alerts.shift(), true);
  }, 2200);
}
function closeSheet() {
  previewOff();
  modal.close();
  G.paused = wasPaused;
  last = performance.now();
  backFocus?.focus();
}
modal.addEventListener('keydown', (e) => e.stopPropagation());
modal.oncancel = (e) => {
  e.preventDefault();
  closeSheet();
};
function sheet(title, style = '') {
  if (!modal.open) {
    wasPaused = G.paused;
    backFocus = document.activeElement;
    G.paused = true;
  }
  previewOff();
  modal.replaceChildren();
  modal.className = 'studio ' + style;
  const head = el('div', modal, undefined, 'top');
  el('h2', head, title);
  modal.setAttribute('aria-label', tr(title));
  button(head, 'Done', closeSheet);
  const pad = el('div', modal, undefined, 'pad');
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  return pad;
}
const labels = ['Original', 'Unlimited', 'Sandbox'];
function modes() {
  const p = sheet('Game mode');
  for (const [i, label] of labels.entries()) {
    const r = el('div', p, undefined, 'row');
    button(
      r,
      label,
      () => {
        location.href = 'http://127.0.0.1:' + (41710 + i);
      },
      label === labels[sandbox ? 2 : 1],
    );
  }
  el('small', p, 'Each mode has its own save. Original opens the upstream game.');
}
const levelLimit = 1000;
function chooseLevel() {
  const title = G.mode === 'title';
  const bin = G.rescue;
  ok(
    bin
      ? binStage.canChooseRound()
      : title || available() || (!sandbox && G.mode === 'dispose' && !G.dropping && !G.hold && !G.cut),
    'Finish the current action first',
  );
  const current = bin ? bin.T : G.level;
  const saved = bin && binStage.nextBinLevel();
  const p = sheet(bin ? 'Choose bin level' : 'Choose level', bin ? 'binPicker' : '');
  modal.querySelector('.top button').textContent = tr('Cancel');
  const form = el('form', p);
  const input = el('input', field(form, 'Level'));
  Object.assign(input, {
    type: 'number',
    min: 1,
    max: levelLimit,
    required: true,
    value: Math.min(current, levelLimit),
    inputMode: 'numeric',
  });
  input.id = 'levelNumber';
  const nav = row(form);
  const back = button(nav, '‹', () => draw(first - 20));
  back.setAttribute('aria-label', tr('Previous levels'));
  const range = el('span', nav);
  const forward = button(nav, '›', () => draw(first + 20));
  forward.setAttribute('aria-label', tr('More levels'));
  const grid = el('div', form, undefined, 'puzzleGrid');
  const warning = el('p', form);
  const start = el('button', form, 'Play level', 'hot');
  start.type = 'submit';
  function openRound(n) {
    ok(G.rescue === bin && binStage.canChooseRound(), 'Finish the current action first');
    closeSheet();
    resumeGame();
    binStage.chooseRound(n);
  }
  if (bin && saved !== current)
    button(form, 'Resume level ' + saved, () => openRound(saved)).id = 'resumeBin';
  let first;
  function highlight() {
    const n = input.valueAsNumber;
    for (const b of grid.children) b.setAttribute('aria-pressed', String(+b.dataset.level === n));
    start.disabled = !input.validity.valid || n === current;
    start.textContent = tr(start.disabled ? 'Play level' : 'Play level ' + n);
    warning.textContent = bin
      ? n === saved
        ? ''
        : tr('Practice leaves your saved bin level unchanged.')
      : title && !data.board && current === 1
        ? ''
        : tr('Switching replaces the current board and its undo history.');
  }
  function draw(from) {
    first = from;
    grid.replaceChildren();
    back.disabled = first === 1;
    forward.disabled = first + 19 >= levelLimit;
    range.textContent = tr(first + ' to ' + (first + 19));
    for (let n = first; n < first + 20; n++) {
      const b = button(grid, n, () => {
        input.value = n;
        highlight();
      });
      b.dataset.level = n;
      if (n === current) b.setAttribute('aria-current', 'true');
    }
    highlight();
  }
  const pageStart = () => 1 + 20 * Math.floor((input.valueAsNumber - 1) / 20);
  input.oninput = () => (input.validity.valid && pageStart() !== first ? draw(pageStart()) : highlight());
  draw(pageStart());
  form.onsubmit = (e) => {
    e.preventDefault();
    const n = input.valueAsNumber;
    if (!int(n, 1, levelLimit) || n === current) return;
    try {
      if (bin) openRound(n);
      else if (sandbox) {
        if (title) {
          const fresh = newBoard(n);
          ok(fresh.items.length <= cfg.max, 'Raise the character limit');
          closeSheet();
          pendingBoard = fresh;
          startGame();
        } else {
          reset(n);
          closeSheet();
          resumeGame();
        }
      } else {
        closeSheet();
        playLevel(n);
      }
    } catch (err) {
      toast(err.message);
    }
  };
}
function settings() {
  const p = sheet('Settings');
  if (!G.rescue) button(field(p, 'Level ' + G.level), 'Choose level', chooseLevel);
  const group = (s) => el('h3', p, s);
  function rangeSetting(k, s, step = 1, fn = () => {}, type) {
    numeric(
      p,
      s,
      cfg[k],
      ...numbers[k],
      step,
      (v) => {
        cfg[k] = v;
        fn(v);
        save();
      },
      type,
    );
  }
  if (sandbox) {
    group('Board');
    const size = numeric(p, 'Side length', G.N, 2, 12, 1, () => {}, 'number');
    button(field(p, 'Return all pieces to the tray'), 'Resize', () => {
      ok(available(), 'Wait for the current action');
      change(
        'resize',
        (b) => {
          b.n = +size.value;
          b.items.forEach((t) => (t.pos = null));
        },
        +size.value !== board.n,
      );
      closeSheet();
    });
    toggle(p, 'progress', 'Advance after the last discard');
    toggle(p, 'rotate', 'Allow rotation');
    toggle(p, 'strict', 'Strict placement');
    toggle(p, 'placed', 'Cut placed pieces');
    group('Fragments');
    select(
      field(p, 'After cutting'),
      ['Keep face', 'Original', 'Inherit', 'Preserve', 'Regenerate'],
      cfg.rule,
      (v) => {
        cfg.rule = v;
        save();
      },
      'After cutting',
    );
    toggle(p, 'regenFace', 'Regenerate missing features');
    toggle(p, 'regenLimbs', 'Regenerate missing limbs');
    rangeSetting('auto', 'Automatic cutting speed');
    rangeSetting('rate', 'Animation speed', 0.25);
    toggle(p, 'reactions', 'Character reactions');
    rangeSetting('frequency', 'Reaction frequency', 0.25);
    group('Performance');
    rangeSetting('quality', 'Pixel ratio limit', 0.5, resize);
    rangeSetting('tray', 'Tray columns', 1, resize);
    const cap = numeric(
      p,
      'Character limit',
      cfg.max,
      Math.max(5, G.pieces.length),
      500,
      1,
      (v) => {
        cfg.max = v;
        save();
      },
      'number',
    );
    cap.disabled = !available();
    toggle(p, 'cleanup', 'Clear puddles after cuts');

    const sizes = G.pieces.map((p) => p.cells.length);
    group('Statistics');
    for (const [s, v] of Object.entries({
      Session: Math.floor(seconds / 60) + ' min ' + Math.floor(seconds % 60) + ' s',
      Active: sizes.length,
      Smallest: sizes.length ? Math.min(...sizes) : 0,
      Largest: sizes.length ? Math.max(...sizes) : 0,
      Cuts: stats.cuts,
      'Fragments created': stats.parts,
      Restored: stats.restored,
      Spawned: stats.spawned,
    }))
      el('b', field(p, s), v);
  }
  group('Sound');
  if (sandbox) rangeSetting('volume', 'Volume', 1, volume);
  select(
    field(p, 'Impact sounds'),
    ['Natural', 'Classic'],
    cfg.natural ? 'Natural' : 'Classic',
    (v) => {
      cfg.natural = v === 'Natural';
      SND.stopImpacts();
      save();
    },
    'Impact sounds',
  );
  group('Achievements');
  toggle(p, 'notify', 'Show notifications');
  toggle(p, 'chime', 'Play unlock sound');
  const r = row(p);
  r.classList.add('separate');
  button(r, 'Achievements', achievements);
  button(r, 'Change mode', modes);
}
function icon(parent, i) {
  const c = el('canvas', parent);
  c.width = c.height = 96;
  c.setAttribute('aria-hidden', 'true');
  const g = c.getContext('2d');
  g.scale(2, 2);
  g.fillStyle = palette[(i * 5 + 1) % 12];
  g.beginPath();
  g.roundRect(1, 1, 46, 46, 9);
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = '#472f22';
  g.stroke();
  const rect = (x, y, w, h, col = '#fff4da') => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
    g.strokeRect(x, y, w, h);
  };
  if ([0, 1, 2, 4, 5, 12, 18].includes(i)) {
    const n = [3, 1, 2, 1, 4, 3][i] || 2,
      s = 30 / n;
    for (let x = 0; x < n; x++)
      for (let y = 0; y < n; y++)
        rect(9 + x * s, 9 + y * s, s - 2, s - 2, (x + y + i) % 3 ? '#fff4da' : '#ffe045');
  } else if ([6, 7, 8, 9, 10, 14, 19, 20].includes(i)) {
    rect(10, 12, 28, 23);
    if (i !== 9)
      for (const x of [18, 30]) {
        g.beginPath();
        g.fillStyle = '#442816';
        g.arc(x, 22, 2.6, 0, Math.PI * 2);
        g.fill();
      }
    if (i === 8 || i === 10) for (const x of [12, 32]) rect(x, 34, 4, 7);
    if (i === 7) rect(20, 6, 8, 8);
    if (i !== 9) {
      g.beginPath();
      g.arc(24, 26, 4, 0, Math.PI);
      g.stroke();
    }
  } else {
    g.beginPath();
    for (let j = 0; j < 10; j++) {
      const a = (j * Math.PI) / 5,
        r = j % 2 ? 10 : 19;
      g.lineTo(24 + r * Math.sin(a), 25 - r * Math.cos(a));
    }
    g.closePath();
    g.fillStyle = '#fff3b0';
    g.fill();
    g.stroke();
    g.fillStyle = '#4b291b';
    g.textAlign = 'center';
    g.font = 'bold 13px system-ui';
    g.fillText(
      { 3: 'K', 11: '↶', 13: '+', 15: '!', 16: '0', 17: '✓', 21: '?', 22: 'V', 23: '★' }[i] || '',
      24,
      29,
    );
  }
}
function achievements() {
  const p = sheet('Achievements'),
    count = registry.filter((a) => data.dates[a.id]).length;
  el(
    'b',
    p,
    count + ' of ' + registry.length + ' unlocked · ' + Math.round((count * 100) / registry.length) + '%',
  );
  const bar = el('progress', p);
  bar.max = registry.length;
  bar.value = count;
  const r = row(p),
    filter = select(r, ['All', 'Unlocked', 'Locked'], 'All', render, 'Filter'),
    sort = select(r, ['Default', 'Recent', 'Progress', 'Name'], 'Default', render, 'Sort');
  const list = el('div', p);
  function render() {
    list.replaceChildren();
    const pct = (a) => (data.progress[a.id] || 0) / a.goal,
      date = (a) => data.dates[a.id] || 0;
    const items = registry.filter(
      (a) => filter.value === 'All' || !!date(a) === (filter.value === 'Unlocked'),
    );
    items.sort((a, b) =>
      sort.value === 'Recent'
        ? date(b) - date(a)
        : sort.value === 'Progress'
          ? pct(b) - pct(a)
          : sort.value === 'Name'
            ? tr(a.name).localeCompare(tr(b.name))
            : a.i - b.i,
    );
    for (const a of items) {
      const t = date(a),
        l = el('div', list, undefined, 'award' + (t ? '' : ' locked'));
      icon(l, a.i);
      const box = el('div', l);
      el('b', box, a.name);
      if (t) {
        el('small', box, a.desc);
        el('small', box, new Date(t).toLocaleString(isKo() ? 'ko-KR' : 'en-US'));
      } else {
        el('small', box, 'Locked');
        if (a.goal > 1 && pct(a) > 0) {
          const meter = el('progress', box);
          meter.max = 100;
          meter.value = Math.floor(pct(a) * 100);
          meter.setAttribute('aria-label', tr('Progress'));
        }
      }
    }
    if (!items.length) el('p', list, 'No achievements in this view.');
  }
  render();
}
function spawnDialog() {
  const p = sheet('New block');
  numeric(p, 'Cells', cfg.size, 1, 100, 1, (v) => (cfg.size = v), 'number');
  numeric(p, 'Seed', cfg.seed, 0, 2147483647, 1, (v) => (cfg.seed = v), 'number');
  const r = row(p);
  r.classList.add('separate');
  button(
    r,
    'Random shape',
    () => {
      spawn(design(M.random(cfg.size, cfg.seed), palette[cfg.seed % 12], false));
      cfg.seed = (cfg.seed + 1) % 2147483648;
      persist();
      closeSheet();
    },
    true,
  );
  button(r, 'Create character', editor);
  for (const t of data.presets)
    button(field(p, t.name, true), 'Spawn', () => {
      spawn(t.body, true);
      closeSheet();
    });
}
function askReset() {
  ok(available(), 'Finish the current action first');
  const p = sheet('Reset sandbox?');
  el(
    'p',
    p,
    'Replace this board and its history with a fresh puzzle. Presets and achievements stay saved.',
  );
  const r = row(p);
  button(r, 'Cancel', closeSheet);
  button(
    r,
    'Reset sandbox',
    () => {
      reset();
      closeSheet();
    },
    true,
  );
}
function chooseMany() {
  multi = !multi;
  batch.clear();
  if (multi && G.selected) batch.add(G.selected.id);
  deselect();
  refresh();
}
function markSelection() {
  for (const p of G.pieces)
    if (p.m) {
      const mark = batch.has(p.id);
      if (!!p.mark !== mark) {
        p.m.capMat.emissive.setHex(mark ? 0x80602a : 0);
        p.mark = mark;
      }
    }
  refresh();
}
const belt = el('div', null, undefined, 'studio');
belt.id = 'belt';
let nextPuzzle,
  redo,
  split,
  choose,
  stop,
  more,
  open = true;
function refresh() {
  if (!sandbox || !redo || G.rescue) return;
  const busy = !!job || !!queue.length;
  nextPuzzle.hidden = !clearedTray();
  nextPuzzle.disabled = !available();
  $('#cutBtn').hidden = !nextPuzzle.hidden && !G.pieces.some((p) => p.canCut && cfg.placed);
  $('#undoBtn').disabled = !undoStack.length || busy || !!G.cut;
  redo.disabled = !redoStack.length || busy || !!G.cut;
  stop.hidden = !busy;
  split.hidden = busy;
  choose.setAttribute('aria-pressed', String(multi));
  const n = multi ? batch.size : G.selected ? 1 : 0;
  const label = tr(multi ? 'Selected ' + n : 'Select');
  if (choose.textContent !== label) choose.textContent = label;
  const text = tr(n ? 'Split selected' : 'Split all');
  if (!busy && split.textContent !== text) split.textContent = text;
  if (document.body.classList.contains('aiming') !== !!G.cut)
    document.body.classList.toggle('aiming', !!G.cut);
  belt.hidden = !open && !busy;
  $('#cutBtn').disabled = busy || !!G.dropping || G.cut?.mode === 'anim' || (!G.cut && !canSplit());
}
function intercept(e) {
  if (G.rescue) return false;
  if (
    G.paused ||
    G.mode !== 'play' ||
    job ||
    queue.length ||
    G.pieces.some((p) => p.state === 'tween' && p.pos && !G.cut)
  )
    return true;
  if (
    binReady() &&
    !multi &&
    !G.hold &&
    !G.dropping &&
    G.selected?.state === 'rack' &&
    binTapped(e.clientX, e.clientY)
  ) {
    startDrop(G.selected);
    return true;
  }
  if (multi && !G.cut) {
    const p = pickPiece(e.clientX, e.clientY);
    if (p) {
      if (batch.has(p.id)) batch.delete(p.id);
      else batch.add(p.id);
      refresh();
    }
    return true;
  }
  return false;
}
function returnToTitle() {
  const p = sheet('Return to title screen?');
  modal.querySelector('.top button').textContent = tr('Cancel');
  const message = G.rescue
    ? 'Completed bin levels stay saved. This round will restart when you return to the bin.'
    : sandbox
      ? 'Your last saved board will be ready to continue. Undo history and queued cuts will clear.'
      : 'You’ll restart from your saved level. Current placements and cuts will clear.';
  el('p', p, message);
  button(row(p), 'Return to title screen', () => location.reload(), true);
}
function mount() {
  const name = sandbox ? 'Sandbox' : 'Unlimited';
  document.body.classList.add(sandbox ? 'workshop' : 'unlimited');
  const label = el('small', null, name + ' · Unofficial mod', 'studio');
  $('.title-name').after(label);
  document.title = 'Block Puzzle · ' + name;
  const card = el('div', $('#titleDlg .card'), undefined, 'studio'),
    r = row(card);
  const labelButton = $('#levelLabel');
  labelButton.title = 'Choose level';
  labelButton.onclick = () => {
    try {
      chooseLevel();
    } catch (e) {
      toast(e.message);
    }
  };
  button(r, 'Choose level', chooseLevel);
  button(r, 'Change mode', modes);
  button(r, 'Achievements', achievements);
  const home = button(null, 'Title screen', returnToTitle);
  home.id = 'titleScreenBtn';
  home.className = 'secondary';
  const binPicker = button(null, 'Choose bin level', chooseLevel);
  binPicker.id = 'binPickerBtn';
  binPicker.className = 'secondary';
  $('#restartBtn').after(binPicker, home);
  const pause = el('div', $('#pauseDlg .card'), undefined, 'studio'),
    actions = row(pause);
  button(actions, 'Settings', settings);
  button(actions, 'Achievements', achievements);
  const medal = button($('nav'), '', achievements);
  medal.title = 'Achievements';
  medal.className = 'medals';
  medal.setAttribute('aria-label', medal.title);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'),
    path = document.createElementNS(svg.namespaceURI, 'path');
  svg.setAttribute('viewBox', '0 0 24 24');
  path.setAttribute('d', 'M6 3h12v4q0 8-6 8T6 7zM6 5H2q0 6 5 6m11-6h4q0 6-5 6m-5 4v5m-5 1h10');
  svg.append(path);
  medal.append(svg);
  if (!sandbox) {
    const t = el('div', $('.tools'), undefined, 'studio');
    button(t, 'Unlimited', settings);
  } else {
    $('footer').before(belt);
    const controls = el('div', $('footer'), undefined, 'studio'),
      r = row(controls);
    nextPuzzle = button(r, 'Next puzzle', () => reset(board.round + 1), true);
    nextPuzzle.id = 'nextPuzzle';
    button(r, 'Tools', (b) => {
      open = !open;
      b.setAttribute('aria-pressed', String(open));
      refresh();
      resize();
    });
    button(r, 'Settings', settings);
    const capture = (sel, fn) =>
      $(sel).addEventListener(
        'click',
        (e) => {
          if (G.rescue) return;
          e.stopImmediatePropagation();
          try {
            fn();
          } catch (e) {
            toast(e.message);
          }
        },
        true,
      );
    capture('#undoBtn', () => historyStep(true));
    capture('#redoBtn', askReset);
    $('#cutBtn').addEventListener(
      'click',
      (e) => {
        if (G.rescue) return;
        if (
          job ||
          queue.length ||
          G.hold ||
          G.cut?.mode === 'anim' ||
          (!G.cut && (G.dropping || G.mode !== 'play'))
        )
          e.stopImmediatePropagation();
        else {
          multi = false;
          batch.clear();
        }
      },
      true,
    );
    button(belt, '+ Block', spawnDialog, true);
    button(belt, 'Character', editor);
    choose = button(belt, 'Select', chooseMany);
    split = button(belt, 'Split all', () => {
      const a = selected();
      schedule(a.length ? a : G.pieces);
    });
    stop = button(belt, 'Stop cutting', cancel, true);
    for (const name of ['Rotate', 'Restore', 'Glue']) button(belt, name, () => operation(name));
    more = button(belt, 'More', () => {
      const p = sheet('Piece tools');
      for (const name of ['Duplicate', 'To tray', 'Delete'])
        button(row(p), name, () => {
          operation(name);
          closeSheet();
        });
      button(row(p), 'Select family', () => {
        const root = selected()[0]?.record.root;
        ok(root, 'Select a piece first');
        multi = true;
        batch = new Set(G.pieces.filter((p) => p.record.root === root).map((p) => p.id));
        deselect();
        closeSheet();
      });
      button(row(p), 'Clear board', () => {
        change('clear', (b) => b.items.forEach((i) => (i.pos = null)));
        closeSheet();
      });
    });
    redo = button(belt, 'Redo', () => historyStep(false));
    // Consume Escape before the game's document-level pause shortcut only
    // when there is a sandbox action to cancel.
    document.addEventListener(
      'keydown',
      (e) => {
        if (e.key !== 'Escape' || modal.open || G.paused || G.mode !== 'play' || G.rescue) return;
        if (!(job || queue.length || G.cut || multi || G.selected)) return;
        e.stopImmediatePropagation();
        e.preventDefault();
        if (job || queue.length) cancel();
        else if (G.cut) exitCutMode();
        else {
          multi = false;
          batch.clear();
          deselect();
          refresh();
        }
      },
      true,
    );
    document.addEventListener('keydown', (e) => {
      if (
        G.rescue ||
        modal.open ||
        G.paused ||
        G.mode !== 'play' ||
        e.target.matches('input,select,textarea')
      )
        return;
      try {
        const k = e.key.toLowerCase();
        if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'y')) {
          e.preventDefault();
          historyStep(k === 'z' && !e.shiftKey);
        } else if (!e.ctrlKey && !e.metaKey && available()) {
          if (k === 'r') operation('Rotate');
          if (k === 'delete') operation('Delete');
          if (k === 'c') editor();
          if (k === 's') $('#cutBtn').click();
          if (k === 'p' && G.pieces.length) {
            e.preventDefault();
            const i = G.pieces.indexOf(G.selected);
            G.selected = G.pieces[(i + 1) % G.pieces.length];
          }
          if (k.startsWith('arrow') && G.selected) {
            const p = G.selected,
              pos = { ...(p.pos || { x: 0, y: 0 }) };
            if (p.pos) {
              pos.x += Number(k === 'arrowright') - Number(k === 'arrowleft');
              pos.y += Number(k === 'arrowdown') - Number(k === 'arrowup');
            }
            if (fits(p, pos.x, pos.y)) putDown(p, pos, null, true);
            else api.miss();
          }
        }
      } catch (err) {
        toast(err.message);
      }
    });
    canvas.tabIndex = 0;
    refresh();
  }
  languageChanged();
  new MutationObserver(languageChanged).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang'],
  });
  if (recovery) toast(recovery);
  resize();
}
Object.assign(api, {
  mood(p) {
    if (p.previewMood) return p.previewMood;
    if (!cfg.reactions) return (p.custom?.mood !== 'auto' && p.custom?.mood) || 'hope';
    if (p.custom && p.custom.mood !== 'auto' && p.state === 'rack' && p.tmpUntil < G.time)
      return p.custom.mood;
    return (
      (cfg.frequency > 0 && (G.time * cfg.frequency + p.seed) % 2 < cfg.frequency * 2 && expression(p)) ||
      shownMood(p)
    );
  },
  worldChanged(inside) {
    const label = $('#levelLabel');
    label.title = tr(inside ? 'Choose bin level' : 'Choose level');
    if (inside) {
      multi = false;
      batch.clear();
    } else refresh();
  },
  intercept,
  askReset,
});
queueMicrotask(mount);
