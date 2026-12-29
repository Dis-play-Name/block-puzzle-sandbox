function editor() {
  ok(available(), 'Finish the current action first');
  const pad = sheet('Character creator', 'editor');
  let d = design(
      [
        [1, 1],
        [1, 2],
        [2, 2],
        [3, 2],
        [1, 3],
        [2, 3],
        [3, 3],
      ],
      palette[0],
    ),
    size = 6,
    tab = 'Body',
    active = 0,
    action = 'Idle',
    erase = false;
  let past = [],
    future = [],
    drag = null,
    index = -1;
  const tabs = row(pad),
    shell = el('div', pad, undefined, 'workspace separate'),
    left = el('div', shell),
    right = el('div', shell);
  const grid = el('div', left, undefined, 'grid'),
    tools = el('div', left, undefined, 'separate'),
    msg = el('div', left, undefined, 'alert');
  const view = el('canvas', right, undefined, 'preview');
  view.width = view.height = 480;
  select(
    field(right, 'Preview'),
    ['Idle', 'Run', 'Lift', 'Cut', 'Place'],
    action,
    (v) => {
      action = v;
      paint();
    },
    'Preview',
  );
  const options = el('div', right),
    r = row(pad);
  r.classList.add('separate');
  const name = el('input', r);
  name.type = 'text';
  name.maxLength = 36;
  name.value = tr('Poppy');
  name.setAttribute('aria-label', tr('Name'));
  const preset = () => checkPreset({ name: name.value.trim(), v: 1, body: d });
  const savePreset = () => {
    const v = preset();
    if (index < 0) {
      ok(data.presets.length < 40, 'Limit of 40 presets');
      index = data.presets.length;
    }
    data.presets[index] = v;
    save();
    render();
    toast('Preset saved');
  };
  button(r, 'Save preset', savePreset);
  button(
    r,
    'Spawn',
    () => {
      spawn(preset().body, true);
      closeSheet();
    },
    true,
  );
  const library = row(pad);
  function replace(v, i = -1) {
    rememberEdit();
    index = i;
    name.value = v.name;
    d = copy(v.body);
    size = Math.max(6, ...bounds(d.c));
    active = 0;
    tab = 'Body';
    render();
  }
  function list() {
    library.replaceChildren();
    select(
      library,
      ['Presets', ...data.presets.map((v, i) => i + 1 + '. ' + v.name)],
      index < 0 ? 'Presets' : index + 1 + '. ' + data.presets[index].name,
      (v) => {
        const i = parseInt(v) - 1;
        if (i >= 0) replace(data.presets[i], i);
        else index = -1;
      },
      'Presets',
    );
    button(library, 'Duplicate', () => {
      index = -1;
      name.value = name.value.slice(0, 30) + (isKo() ? ' 복사본' : ' copy');
      savePreset();
    });
    button(library, 'Export', () => {
      const value = preset(),
        link = el('a'),
        url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }));
      link.href = url;
      link.download = 'character.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    });
    const input = el('input', library);
    input.type = 'file';
    input.accept = '.json';
    input.hidden = true;
    input.onchange = async () => {
      try {
        const f = input.files[0];
        ok(f && f.size <= 32768, 'Choose a JSON file under 32 KB');
        const v = checkPreset(JSON.parse(await f.text()));
        if (modal.open && pad.isConnected) replace(v);
      } catch (e) {
        toast('Invalid preset. ' + e.message);
      }
    };
    button(library, 'Import', () => input.click());
    if (index >= 0)
      button(library, 'Remove preset', () => {
        data.presets.splice(index, 1);
        index = -1;
        save();
        list();
      });
  }
  function rememberEdit() {
    past.push(copy(d));
    if (past.length > 40) past.shift();
    future = [];
  }
  function edit(fn) {
    rememberEdit();
    fn();
    render();
  }
  function undoEdit(a, b) {
    if (a.length) {
      b.push(d);
      d = a.pop();
      size = Math.max(size, ...bounds(d.c));
      render();
    }
  }
  function validCell(x, y) {
    return d.c.findIndex(([a, b]) => x === a && y === b);
  }
  function repair() {
    if (!d.c.length) {
      d.features = [];
      return;
    }
    for (const f of d.features)
      if (validCell(f.x, f.y) < 0) {
        const [x, y] = [...d.c].sort(
          ([x, y], [u, v]) => Math.hypot(x - f.x, y - f.y) - Math.hypot(u - f.x, v - f.y),
        )[0];
        f.x = x;
        f.y = y;
      }
  }
  function paint() {
    const f = d.features[active];
    for (const b of grid.children) {
      const x = +b.dataset.x,
        y = +b.dataset.y,
        fill = validCell(x, y) >= 0;
      b.className = (fill ? 'filled' : '') + (tab !== 'Body' && f?.x === x && f.y === y ? ' anchor' : '');
      b.style.backgroundColor = fill ? d.color : '';
      b.setAttribute('aria-pressed', String(fill));
    }
    try {
      validate(d, moods);
      msg.textContent = '';
      previewOn(transform(d), view, action);
    } catch (e) {
      previewOff();
      view.getContext('2d').clearRect(0, 0, 480, 480);
      msg.textContent = tr(e.message);
    }
  }
  function changeCell(x, y, remove) {
    const i = validCell(x, y);
    if (tab === 'Body') {
      if (i >= 0 && remove) d.c.splice(i, 1);
      else if (i < 0 && !remove && d.c.length < 100) {
        d.c.push([x, y]);
        if (d.c.length === 1) d.features = standard(d.c);
      }
      repair();
    } else if (i >= 0 && d.features[active]) {
      const f = d.features[active];
      for (const q of d.features)
        if (q === f || (MILD && tab === 'Face' && q.k < 3 && q.g === f.g)) {
          q.x = x;
          q.y = y;
        }
    }
    paint();
  }
  function pointer(e) {
    const b = document.elementFromPoint(e.clientX, e.clientY);
    if (!drag || b?.parentNode !== grid || drag.last === b) return;
    drag.last = b;
    changeCell(+b.dataset.x, +b.dataset.y, drag.remove);
  }
  grid.onpointerdown = (e) => {
    if (e.target.parentNode !== grid || drag) return;
    rememberEdit();
    grid.setPointerCapture(e.pointerId);
    drag = { remove: erase || e.target.classList.contains('filled') };
    pointer(e);
  };
  grid.onpointermove = pointer;
  grid.onlostpointercapture = () => {
    drag = null;
    render();
  };
  function body() {
    const bar = row(tools);
    button(
      bar,
      erase ? 'Erase' : 'Paint',
      () => {
        erase = !erase;
        render();
      },
      erase,
    );
    button(bar, 'Rotate', () => edit(() => (d = transform(d, 'turn'))));
    button(bar, 'Mirror', () => edit(() => (d = transform(d, 'mirror'))));
    button(bar, 'Clear', () =>
      edit(() => {
        d.c = [];
        d.features = [];
      }),
    );
    numeric(
      options,
      'Grid size',
      size,
      Math.max(2, ...bounds(d.c)),
      12,
      1,
      (v) => {
        size = v;
        render();
      },
      'number',
    );
    const swatches = el('div', options, undefined, 'palette');
    for (const color of palette) {
      const b = button(swatches, '', () => edit(() => (d.color = color)));
      b.style.backgroundColor = color;
      b.setAttribute('aria-label', color);
      if (d.color === color) b.className = 'active';
    }
    const color = el('input', field(options, 'Body color'));
    color.type = 'color';
    color.value = d.color;
    color.onchange = () => edit(() => (d.color = color.value));
    const imp = field(options, 'Import shape');
    select(
      imp,
      ['Choose a piece', ...G.pieces.map((p, i) => i + 1 + '. ' + p.cells.length + ' cells')],
      'Choose a piece',
      (v) => {
        const p = G.pieces[parseInt(v) - 1];
        if (p)
          edit(() => {
            d = design(copy(p.cells), p.record.d.color);
            size = Math.max(size, ...bounds(d.c));
          });
      },
      'Import shape',
    );
  }
  function drawingTools() {
    const entries = d.features
      .map((f, i) => ({ f, i }))
      .filter(({ f, i }) => f.k < 3 && d.features.findIndex((q) => q.k < 3 && q.g === f.g) === i);
    if (!entries.some((t) => t.i === active)) active = entries[0]?.i ?? -1;
    const f = d.features[active],
      bar = row(tools);
    if (f) {
      select(
        bar,
        entries.map((t) => String(t.i + 1)),
        String(active + 1),
        (v) => {
          active = Number(v) - 1;
          render();
        },
        'Face',
      );
      const group = d.features.filter((q) => q.k < 3 && q.g === f.g);
      button(bar, 'Remove', () => edit(() => (d.features = d.features.filter((q) => !group.includes(q)))));
      button(bar, 'Turn face', () =>
        edit(() =>
          group.forEach((q) => {
            [q.u, q.v] = [-q.v, q.u];
            q.a = (q.a + 450) % 360;
          }),
        ),
      );
      const scale = numeric(options, 'Scale', f.s, 0.4, 2, 0.05, (v) => {
        group.forEach((q) => (q.s = v));
        paint();
      });
      scale.onpointerdown = scale.onkeydown = rememberEdit;
    }
    button(bar, 'Add face', () => {
      const g = [0, 1, 2, 3, 4, 5, 6, 7].find((g) => !entries.some((t) => t.f.g === g));
      ok(g !== undefined && d.features.length <= 21, 'Limit of 24 features');
      edit(() => {
        active = d.features.length;
        d.features.push(
          ...standard(d.c)
            .slice(0, 3)
            .map((q) => ({ ...q, g })),
        );
      });
    });
    button(bar, 'Reset face', () =>
      edit(() => {
        d.features = d.features.filter((q) => q.k >= 3).concat(standard(d.c).slice(0, 3));
      }),
    );
    el('small', options, 'This edition uses a single drawing for each face.');
  }
  function features() {
    if (MILD && tab === 'Face') return drawingTools();
    const face = tab === 'Face',
      accept = (f) => f.k < 3 === face,
      entries = d.features.map((f, i) => ({ f, i })).filter((t) => accept(t.f));
    if (!entries.some((t) => t.i === active)) active = entries[0]?.i ?? -1;
    const f = d.features[active],
      bar = row(tools);
    if (f) {
      const entriesText = entries.map((t) => t.i + 1 + '. ' + M.kinds[t.f.k]);
      select(
        bar,
        entriesText,
        active + 1 + '. ' + M.kinds[f.k],
        (v) => {
          active = parseInt(v) - 1;
          render();
        },
        'Attachment',
      );
      button(bar, 'Remove', () => edit(() => d.features.splice(active, 1)));
      for (const [key, label, lo, hi, step] of [
        ['u', 'Horizontal', -0.4, 0.4, 0.01],
        ['v', 'Vertical', -0.4, 0.4, 0.01],
        ['a', 'Angle', -180, 180, 5],
        ['s', face ? 'Scale' : 'Length', 0.4, 2, 0.05],
      ]) {
        const e = numeric(
          options,
          label,
          key === 'a' && f.a > 180 ? f.a - 360 : f[key],
          lo,
          hi,
          step,
          (v) => {
            f[key] = v;
            paint();
          },
        );
        e.onpointerdown = rememberEdit;
        e.onkeydown = rememberEdit;
      }
      if (face) {
        const group = d.features.filter((q) => q.k < 3 && q.g === f.g);
        const t = row(tools);
        button(t, 'Move face here', () =>
          edit(() =>
            group.forEach((q) => {
              q.x = f.x;
              q.y = f.y;
            }),
          ),
        );
        button(t, 'Turn face', () =>
          edit(() =>
            group.forEach((q) => {
              [q.u, q.v] = [-q.v, q.u];
              q.a = (q.a + 450) % 360;
            }),
          ),
        );
      } else {
        button(row(tools), 'Mirror attachment', () => {
          const x = bounds(d.c)[0] - 1 - f.x;
          ok(validCell(x, f.y) >= 0, 'No body cell opposite this limb');
          edit(() => {
            f.x = x;
            f.u = -f.u;
            f.a = -f.a;
            f.k = f.k % 2 ? f.k + 1 : f.k - 1;
          });
        });
      }
    }
    const addRow = row(tools);
    const list = M.kinds.filter((_, k) => accept({ k })),
      kind = select(addRow, list, list[0], () => {}, 'New feature');
    function append(full = false) {
      ok(d.features.length + (full ? 3 : 1) <= 24, 'Limit of 24 features');
      const additions = full ? standard(d.c).slice(0, 3) : [standard(d.c)[M.kinds.indexOf(kind.value)]];
      const g = full
        ? [0, 1, 2, 3, 4, 5, 6, 7].find((g) => !d.features.some((t) => t.k < 3 && t.g === g))
        : f?.g || 0;
      ok(g !== undefined);
      edit(() => {
        active = d.features.length;
        d.features.push(...additions.map((q) => ({ ...q, g })));
      });
    }
    button(addRow, 'Add', () => append());
    if (face) {
      button(addRow, 'Add face', () => append(true));
      select(
        field(options, 'Expression'),
        ['auto', ...moods],
        d.mood,
        (v) => edit(() => (d.mood = v)),
        'Expression',
      );
    }
    const t = row(tools);
    button(t, 'Remove all', () => edit(() => (d.features = d.features.filter((q) => !accept(q)))));
    button(t, 'Reset ' + tab.toLowerCase(), () =>
      edit(() => {
        d.features = d.features.filter((q) => !accept(q)).concat(standard(d.c).filter(accept));
        if (face) d.mood = 'auto';
      }),
    );
  }
  function render() {
    tabs.replaceChildren();
    tools.replaceChildren();
    options.replaceChildren();
    grid.replaceChildren();
    for (const s of ['Body', 'Face', 'Limbs']) {
      const t = button(
        tabs,
        s,
        () => {
          tab = s;
          active = 0;
          render();
        },
        s === tab,
      );
      t.disabled = s !== 'Body' && !d.c.length;
    }
    button(tabs, 'Undo', () => undoEdit(past, future)).disabled = !past.length;
    button(tabs, 'Redo', () => undoEdit(future, past)).disabled = !future.length;
    grid.style.gridTemplateColumns = 'repeat(' + size + ',1fr)';
    grid.style.gridTemplateRows = grid.style.gridTemplateColumns;
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const b = el('button', grid);
        b.dataset.x = x;
        b.dataset.y = y;
        b.setAttribute('aria-label', tr('Column ' + (x + 1) + ' row ' + (y + 1)));
        b.onclick = (e) => {
          if (e.detail === 0) edit(() => changeCell(x, y, erase || validCell(x, y) >= 0));
        };
      }
    if (!d.c.length) tab = 'Body';
    if (tab === 'Body') body();
    else features();
    list();
    paint();
  }
  render();
}
