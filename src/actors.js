const uvPieces = new Map();
function colorIndex(hex) {
  const col = new THREE.Color(hex);
  let best = Infinity,
    index = 0;
  palette.forEach((v, i) => {
    const c = new THREE.Color(v),
      d = (c.r - col.r) ** 2 + (c.g - col.g) ** 2 + (c.b - col.b) ** 2;
    if (d < best) {
      best = d;
      index = i;
    }
  });
  return index;
}
function skin(p, hex) {
  const m = p.m,
    col = new THREE.Color(hex);
  if (palette[p.color].toLowerCase() === hex.toLowerCase()) return;
  const t = pieceTopTexture(p, col);
  t.repeat.set(1 / p.w, 1 / p.h);
  t.offset.set(0.5, 0.5);
  t._refs = 1;
  if (--m.topTex._refs <= 0) m.topTex.dispose();
  m.capMat.map = m.topTex = t;
  m.col = col;
  for (const [mat, scale] of [
    [m.sideMat, 0.8],
    [m.armMat, 0.92],
    [m.limbMat, 0.55],
  ])
    mat.color.copy(col).multiplyScalar(scale);
}
function region(k) {
  if (uvPieces.has(k)) return uvPieces.get(k);
  const [x, y, w, h] = [
    [19, 8, 109, 118],
    [128, 8, 109, 118],
    [55, 126, 146, 66],
  ][k];
  const geo = new THREE.PlaneGeometry(w / 256, h / 256),
    uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (x + w * uv.getX(i)) / 256, 1 - (32 + y + h * (1 - uv.getY(i))) / 256);
  geo.rotateX(-Math.PI / 2);
  uvPieces.set(k, geo);
  return geo;
}
let drawingPlane;
function placeDrawing(p, x, z, width, angle = 0) {
  drawingPlane ||= new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(drawingPlane, BAM.mat(p.color));
  mesh.position.set(x, TOP + 0.006, z);
  mesh.scale.setScalar(width);
  mesh.rotation.y = (-angle * Math.PI) / 180;
  mesh.renderOrder = 2;
  p.m.body.add(mesh);
  (p.m.drawings ||= []).push(mesh);
}
function wholeDrawing(p) {
  p.m.face?.geometry.setDrawRange(0, 0);
  if (p.fixedFace && !p.designAtCut) {
    const { cx, cz, w } = p.fixedFace;
    placeDrawing(p, cx, cz, Math.min(w, 1));
  }
}
function dressDrawing(p, d) {
  const m = p.m,
    seen = new Set();
  for (const part of [...m.arms, ...m.legs]) m.body.remove(part);
  m.arms = [];
  m.legs = [];
  m.face?.geometry.setDrawRange(0, 0);
  p.custom = d;
  p.hasFace = false;
  for (const f of d.features) {
    const x = f.x + 0.5 - p.w / 2,
      z = f.y + 0.5 - p.h / 2;
    if (f.k < 3) {
      if (seen.has(f.g)) continue;
      seen.add(f.g);
      if (!p.hasFace) p.face = { cx: x, cz: z, cellX: f.x, cellZ: f.y, w: 0.9 };
      p.hasFace = true;
      placeDrawing(p, x, z, 0.9 * f.s, f.a);
    } else {
      const arm = f.k < 5;
      const limb = BAM.limb(
        m.body,
        arm ? 0 : 1,
        x + f.u,
        arm ? TOP * 0.6 : 0.12,
        z + f.v,
        f.k % 2 ? -1 : 1,
        (arm ? 0.72 : 0.5) * f.s,
      );
      limb.userData.f = f;
      (arm ? m.arms : m.legs).push(limb);
    }
  }
}
function dress(p, d) {
  skin(p, d.color);
  if (!d.features) return;
  if (MILD) return dressDrawing(p, d);
  const m = p.m,
    arms = m.arms,
    legs = m.legs,
    pupils = m.pupils;
  for (const part of [...arms, ...legs, ...pupils.map((t) => t.g)])
    part.removeFromParent?.() || m.body.remove(part);
  m.arms = [];
  m.legs = [];
  m.pupils = [];
  m.bits = [];
  m.face.visible = false;
  p.custom = d;
  p.hasFace = d.features.some((f) => f.k < 3);
  for (const f of d.features) {
    const x = f.x + 0.5 - p.w / 2 + f.u,
      z = f.y + 0.5 - p.h / 2 + f.v,
      k = f.k;
    if (k < 3) {
      const t = new THREE.Mesh(region(k), m.face.material);
      t.position.set(x, TOP + 0.006, z);
      t.rotation.y = (-f.a * Math.PI) / 180;
      t.scale.setScalar(0.88 * f.s);
      t.renderOrder = 2;
      t.userData.f = f;
      m.body.add(t);
      m.bits.push(t);
      if (k < 2) {
        const g = pupils[k].g.clone(),
          a = (f.a * Math.PI) / 180,
          dx = (k === 0 ? 2.5 : -2.5) / 256,
          dy = 19 / 256;
        g.position.set(
          x + 0.88 * f.s * (dx * Math.cos(a) - dy * Math.sin(a)),
          TOP + 0.013,
          z + 0.88 * f.s * (dy * Math.cos(a) + dx * Math.sin(a)),
        );
        g.userData = { base: g.position.clone(), f };
        m.body.add(g);
        m.pupils.push({ g, d: g.children[0] });
      }
    } else {
      const arm = k < 5,
        j = (arm ? arms : legs)[(k - 3) % 2].clone();
      const base = V3(x, arm ? TOP - 0.02 : 0.16, z),
        s = k % 2 ? -1 : 1;
      j.position.copy(base);
      j.userData = { base, s, sx: s, front: true, phase: s < 0 ? 0 : Math.PI, f };
      (arm ? m.arms : m.legs).push(j);
      m.body.add(j);
    }
  }
  const ref = d.features.find((f) => f.k < 3);
  if (ref) {
    p.face.cx = ref.x + 0.5 + ref.u - p.w / 2;
    p.face.cz = ref.y + 0.5 + ref.v - p.h / 2;
    p.face.cellX = ref.x;
    p.face.cellZ = ref.y;
  }
  p.face.w = 0.88;
}
function animateBits(p) {
  const m = p.m;
  if (!m?.bits) return;
  for (const t of m.bits) t.material = m.face.material;
  for (const { g, d } of m.pupils) d.scale.multiplyScalar(g.userData.f.s);
}
function rideBits(p, S, whole = false) {
  const m = p.m;
  for (const obj of [...m.bits, ...m.pupils.map((q) => q.g), ...m.arms, ...m.legs]) {
    const a = obj.userData.f,
      f = whole && a.k < 3 ? p.custom.features.find((v) => v.k < 3 && v.g === a.g) : a,
      i = S.parts.findIndex((t) => t.cells.some(([x, y]) => x + t.x0 === f.x && y + t.y0 === f.y));
    if (i < 0) continue;
    const h = S.halves[i];
    h.mesh.add(obj);
    obj.position.x += f.x - a.x - h.ox;
    obj.position.z += f.y - a.y - h.oz;
    if (obj.userData.base) obj.userData.base.copy(obj.position);
  }
}
function steer(j, d) {
  const f = j.userData.f;
  if (f) d.applyAxisAngle(UP, (-f.a * Math.PI) / 180);
}
let preview;
function previewOff() {
  if (!preview) return;
  disposeModel(preview.p);
  preview = null;
}
function previewOn(d, view, action) {
  previewOff();
  try {
    validate(d, moods);
  } catch {
    return;
  }
  const [w, h] = bounds(d.c),
    stage = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(28, 1, 0.05, 100);
  stage.background = new THREE.Color('#dff6e9');
  for (const q of scene.children) if (q.isLight) stage.add(q.clone());
  const p = {
    cells: d.c,
    w,
    h,
    seed: 0.2,
    texSeed: 27,
    color: colorIndex(d.color),
    hasFace: true,
    state: 'rack',
    sc: 1,
    wp: V3(),
    mood: 'hope',
    tmpUntil: 0,
    blinkIn: 2,
    heading: 0,
  };
  buildModel(p, null, stage);
  dress(p, d);
  p.m.shadow.visible = false;
  const z = Math.max(w, h) + 0.65;
  cam.position.set(0, z * 2, z * 1.28);
  cam.lookAt(0, 0.22, 0);
  preview = { p, stage, cam, view, action, time: 0 };
}
function drawPreview(dt) {
  if (!preview) return false;
  const { p, stage, cam, view, action } = preview,
    t = (preview.time += dt);
  const move = action === 'Run',
    hurt = action === 'Cut',
    drop = action === 'Place',
    held = action === 'Lift';
  p.phase = t * 11;
  p.mood = hurt
    ? 'pain'
    : drop
      ? 'proud'
      : held
        ? 'scared'
        : p.custom?.mood === 'auto'
          ? 'hope'
          : p.custom?.mood || 'hope';
  p.previewMood = p.mood;
  p.state = held ? 'held' : 'rack';
  p.m.body.position.y =
    0.13 +
    (move
      ? 0.07 * Math.abs(Math.sin(t * 11))
      : drop
        ? 0.65 * Math.max(0, 1 - (t % 2) * 3)
        : 0.035 * Math.sin(t * 3));
  p.m.body.rotation.z = hurt ? 0.08 * Math.sin(t * 35) : move ? 0.045 * Math.sin(t * 11) : 0;
  p.contort = hurt ? 0.7 : 0;
  poseArms(p, move ? 'pump' : held || hurt ? 'scared' : 'rest', dt);
  poseLegs(p, move ? 'run' : held ? 'kickHeld' : 'tap', dt);
  updateFace(p, dt);
  animateBits(p);
  const size = Math.min(canvas.width, canvas.height) / renderer.getPixelRatio();
  renderer.setViewport(0, 0, size, size);
  renderer.render(stage, cam);
  const px = Math.round(size * renderer.getPixelRatio());
  view.getContext('2d').drawImage(canvas, 0, canvas.height - px, px, px, 0, 0, view.width, view.height);
  renderer.setViewport(
    0,
    0,
    canvas.width / renderer.getPixelRatio(),
    canvas.height / renderer.getPixelRatio(),
  );
  renderer.render(scene, camera);
  return true;
}
Object.assign(api, { animateBits, steer, rideBits, drawPreview });

// Retain the upstream face cell even if a later cut changes the bounding box.
function fitFace(p, face) {
  const occupied = new Set(p.cells.map(String));
  const x = face.cx + p.w / 2,
    z = face.cz + p.h / 2;
  for (let u = Math.floor(x - face.w / 2); u < Math.ceil(x + face.w / 2); u++)
    for (let v = Math.floor(z - 0.375 * face.w); v < Math.ceil(z + 0.375 * face.w); v++) {
      if (!occupied.has([u, v].join()))
        return {
          ...face,
          cx: face.cellX + 0.5 - p.w / 2,
          cz: face.cellZ + 0.5 - p.h / 2,
          w: Math.min(face.w, 0.7),
        };
    }
  return face;
}
function anchorFromRoot(p, it, b) {
  if (MILD) p.keepWhole = true;
  const cells = b.roots.find((r) => r.id === it.root).d.c;
  const [w, h] = bounds(cells),
    face = faceRect({ cells, w, h });
  const k = it.keys.indexOf(cells.findIndex(([x, y]) => x === face.cellX && y === face.cellZ));
  p.hasFace = k >= 0;
  if (!p.hasFace) return;
  const [cellX, cellZ] = p.cells[k];
  let dx = face.cx + w / 2 - face.cellX - 0.5,
    dz = face.cz + h / 2 - face.cellZ - 0.5;
  for (let i = 0; i < it.turn; i++) [dx, dz] = [-dz, dx];
  p.fixedFace = fitFace(p, {
    cellX,
    cellZ,
    cx: cellX + 0.5 + dx - p.w / 2,
    cz: cellZ + 0.5 + dz - p.h / 2,
    w: face.w,
  });
}
function childFace(p, t) {
  const f = p.face,
    cellX = f.cellX - t.x0,
    cellZ = f.cellZ - t.y0;
  if (!p.hasFace || !t.cells.some(([x, z]) => x === cellX && z === cellZ)) return null;
  return fitFace(t, {
    cellX,
    cellZ,
    cx: f.cx + p.w / 2 - t.x0 - t.w / 2,
    cz: f.cz + p.h / 2 - t.y0 - t.h / 2,
    w: f.w,
  });
}
function holdFace(p, S) {
  p.keepCut = !sandbox || cfg.rule === 'Keep face';
  if (!p.keepCut) return false;
  if (p.custom) {
    rideBits(p, S, true);
    return true;
  }
  if (!p.hasFace || !p.m.face) return true;
  const i = S.parts.findIndex((t) => childFace(p, t));
  if (i < 0) return true;
  const h = S.halves[i],
    f = childFace(p, S.parts[i]),
    m = p.m;
  const scale = f.w / p.face.w;
  for (const obj of [m.face, ...m.pupils.map((q) => q.g), ...m.arms]) {
    const base = obj.userData.base;
    if (!base) continue;
    h.mesh.add(obj);
    base.x = f.cx + (base.x - p.face.cx) * scale;
    base.z = f.cz + (base.z - p.face.cz) * scale;
    obj.position.copy(base);
  }
  m.face.userData.w = f.w;
  m.face.scale.set(f.w, 1, f.w);
  return true;
}
function transferFace(p, q) {
  if (MILD) p.keepCut = !sandbox || cfg.rule === 'Keep face';
  if (!p.keepCut) return;
  q.keepWhole = true;
  q.faceSpec = null;
  q.fixedFace = childFace(p, q);
  q.hasFace = q.faceMain = !!q.fixedFace;
  if (p.custom) {
    const indices = q.cells.map(([x, y]) =>
      p.cells.findIndex(([u, v]) => x + q.x0 === u && y + q.y0 === v),
    );
    q.designAtCut = subset(p.record.d, indices, 'Keep face');
    q.hasFace = true;
  }
}
Object.assign(api, { holdFace, transferFace, dress, wholeDrawing });
