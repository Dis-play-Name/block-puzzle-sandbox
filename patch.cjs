const fs = require('node:fs'),
  path = require('node:path');
module.exports = (html, mode) => {
  const lines = html.split('\n'),
    box = mode === 'Sandbox';
  const recent = lines[10466 + 121 - 1]?.trim() === '}';
  const index = (n) => n - 1 + (recent ? (n < 1494 ? 113 : 121) : 0);
  const edit = (n, from, to) => {
    if (!lines[index(n)].includes(from)) throw Error('Patch mismatch ' + n);
    lines[index(n)] = lines[index(n)].replace(from, () => to);
  };
  const after = (n, s) => (lines[index(n)] += '\n' + s);
  const file = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8').replaceAll('\r\n', '\n');
  const bank = {};
  for (const [kind, count] of [
    ['wood', 4],
    ['bin', 3],
    ['plate', 2],
  ]) {
    bank[kind] = Array.from({ length: count }, (_, i) => {
      const name = kind + (i + 1) + '.wav';
      const wav = fs.readFileSync(path.join(__dirname, 'src', 'audio', name));
      if (
        wav.toString('ascii', 0, 4) !== 'RIFF' ||
        wav.toString('ascii', 8, 16) !== 'WAVEfmt ' ||
        wav.readUInt32LE(16) !== 16 ||
        wav.readUInt16LE(20) !== 1 ||
        wav.readUInt16LE(22) !== 1 ||
        wav.readUInt32LE(24) !== 24000 ||
        wav.readUInt16LE(34) !== 16 ||
        wav.toString('ascii', 36, 40) !== 'data' ||
        wav.readUInt32LE(40) !== wav.length - 44 ||
        wav.length <= 44 ||
        wav.length % 2 ||
        wav.length > 48044
      )
        throw Error('Expected short mono PCM at 24 kHz in ' + name);
      return wav.subarray(44).toString('base64');
    });
  }
  after(8465, file('impacts.js') + '\nconst impacts = workshopImpacts(' + JSON.stringify(bank) + ');');
  after(9054, "stopImpacts: impacts.stop, plate(){ if(!impacts.play('plate'))api.thud(); },");
  edit(6182, 'SND.thud && SND.thud()', 'SND.plate()');
  after(9099, "if(impacts.play('wood',p))return;");
  edit(5877, 'SND.whoosh()', 'SND.whoosh(p)');
  edit(5912, 'SND.thud()', 'SND.thud(p)');
  edit(9111, '0.03, { lp:', 'impacts.natural()?0.013:0.03, { lp:');
  edit(9112, 'motor(open) {', 'motor(open) { if(impacts.motor(open))return;');
  edit(9124, '0.4, g * i', 'impacts.natural()?0.086:0.4, g * i * (impacts.natural()?0.35:1)');
  edit(9126, 'whoosh() {', "whoosh(p) { if(impacts.play('air',p))return;");
  edit(9127, 'thud() {', "thud(p) { if(impacts.play('bin',p))return;");
  after(9064, 'if(!on)impacts.stop();');
  edit(8413, 'function suspendAudio() {', 'function suspendAudio() { impacts.stop();');
  edit(863, '<div id="levelLabel">', '<button type="button" id="levelLabel" aria-haspopup="dialog">');
  edit(863, '</div>', '</button>');
  after(10451, 'lab.worldChanged(wasInBin);');
  after(10436, 'L=lab.startLevel(L);');
  if (!box) {
    after(5906, 'lab.forgetChoice();');
    after(9775, 'lab.rememberChoice(L);');
  }
  // Keep the upstream puzzle budget for the solver alone. Play eligibility is
  // based on the live rack, including children of earlier seams.
  edit(5058, '!G.cutsTotal', 'G.rescue && !G.cutsTotal');
  edit(5064, 'G.cutsLeft > 0', '(G.rescue ? G.cutsLeft > 0 : lab.canSplit())');
  edit(5068, 'G.cutsLeft <= 0', '(G.rescue ? G.cutsLeft <= 0 : !lab.canSplit())');
  edit(9655, 'G.cutsLeft <= 0', 'G.rescue && G.cutsLeft <= 0');
  edit(
    4506,
    'G.cutsLeft > 0 && p.canCut && !p.isPart',
    'p.canCut && (!G.rescue || (G.cutsLeft > 0 && !p.isPart))',
  );

  edit(5064, "G.mode === 'play'", "(G.mode === 'play' || (!G.rescue && G.mode === 'dispose'))");
  edit(5068, "G.mode !== 'play'", "(G.mode !== 'play' && (G.rescue || G.mode !== 'dispose'))");
  edit(5064, '(!isFull() || G.rescue) && ', '');
  edit(5068, '(isFull() && !G.rescue) || ', '');
  edit(9613, "G.mode === 'dispose'", "G.mode === 'dispose' && !G.cut");
  edit(7039, 'G.cutsLeft--;', 'if(G.rescue)G.cutsLeft--;');
  edit(5059, 'G.cutsLeft', 'G.rescue?G.cutsLeft:"∞"');
  edit(2844, 'shot, dress,', 'shot, dress, limb,');
  after(2930, 'if(MILD&&p.keepWhole)lab.wholeDrawing(p);');
  after(2947, 'if(MILD&&m.face)m.face.geometry.dispose();');
  edit(2553, '_d.normalize();', 'if(a.userData.f)lab.steer(a,_d);_d.normalize();');
  edit(2884, 'faceRect(p)', '(p.fixedFace || faceRect(p))');
  after(7858, 'if(!G.rescue && lab.holdFace(p,S))return;');
  after(5680, 'if(!G.rescue)lab.transferFace(p,q);');
  edit(5681, 'if (SP) tornRide', 'if (SP && !q.designAtCut) tornRide');
  after(5681, 'if(q.designAtCut)lab.dress(q,q.designAtCut);');
  after(5680, 'if(!G.rescue)q.canCut=q.cells.length>1;');
  after(5081, 'if(!G.rescue&&(!p.canCut||p.cells.length<2||!G.cut||G.cut.mode==="anim"))return;');
  after(7038, 'if(!G.rescue&&!lab.valid(p,seam))return;');
  after(5696, 'if(!G.rescue)lab.parts(p,out);');
  after(5718, 'if(!G.rescue)lab.finish(F);');
  after(4115, 'lab.level();');
  after(4795, 'if(!G.rescue)lab.beforePlace(p,pos,h);');
  after(4811, 'if(!G.rescue)lab.placed();');
  edit(4726, 'if (warned)', 'lab.miss(); if (warned)');
  edit(4749, 'say(', 'lab.miss(); say(');
  after(3669, 'if(!G.rescue&&G.pieces.some(q=>q.isPart))return {kind:"unknown"};');
  edit(9633, '>/ ', '>of ');
  edit(9882, '.levels,', '.studio, .levels,');
  if (box) {
    edit(9868, "startIntro('keepcam')", 'lab.begin()');
    // Keep the filled board editable while arming the native lid and drop path.
    edit(4718, 'binNear(p, true)', 'binNear(p,true) || (lab.binReady() && !p.pos && binTapped(cx,cy))');
    edit(4720, "G.mode === 'dispose'", 'lab.binReady()');
    edit(5753, "G.mode === 'dispose'", 'lab.binReady()');
    edit(5868, 'if (G.pieces.every', 'if (false && G.pieces.every');
    after(5902, 'lab.landed(p);return;');
    edit(4813, 'startBeat()', 'void 0');
    after(4818, 'if(!G.rescue&&p.pos)lab.unplace(p);');
    for (const n of [4583, 4680, 4820, 4577]) edit(n, 'isFull()', '(G.rescue && isFull())');
    edit(
      5094,
      "q.state === 'rack' && !q.pos",
      "(q.state==='rack'||(!G.rescue&&lab.cfg.placed&&q.state==='board'))",
    );
    edit(
      5080,
      'flyTo(',
      'if(!G.rescue&&p.pos){p.state="board";gridWorld(p,p.pos,p.wp);p.wp.y=0;p.sc=BOARD.cs;return} flyTo(',
    );
    edit(3568, '0.9', '(G.rescue||lab.cfg.strict)?0.9:2.5');
    edit(
      4749,
      'if (!fits',
      'if(!G.rescue&&!lab.cfg.strict&&!fits(p,pos.x,pos.y))pos=localDrop(p,pos.x,pos.y,null)||pos; if (!fits',
    );
    edit(4561, 'SND.unlock', 'if(lab.intercept(e))return; SND.unlock');
    edit(3847, 'expression(p)||shownMood(p)', 'G.rescue ? (expression(p)||shownMood(p)) : lab.mood(p)');
    edit(3877, 'updateFaceFx', 'if(p.custom)return; updateFaceFx');
    after(4465, 'if(p.custom)lab.animateBits(p);');
    after(7858, 'if(p.custom){lab.rideBits(p,S);return}');
    after(4004, 'lab.steer(a,d);');
    after(4006, 'if(a.userData.f){limb.scale.y=.55*a.userData.f.s;hand.position.y=.57*a.userData.f.s}');
    after(4026, 'lab.steer(L,dir);');
    after(4028, 'if(L.userData.f)L.scale.y*=L.userData.f.s;');
    edit(3074, 'binR * 0.75', 'binR * (G.rescue ? 0.75 : 1.45)');
    after(
      3052,
      'if(!G.rescue&&order.length>12)regionW=Math.max(regionW,Math.min(lab.cfg.tray,Math.ceil(Math.sqrt(order.length)))*1.14);',
    );
    edit(3054, 's > 0.3', 's > (!G.rescue&&order.length>20?.52:.3)');
    edit(3207, '1, 2', '1, lab.cfg.quality');
    after(9054, 'volume(v){if(ctx)master.gain.setTargetAtTime(on?.95*v:0,now(),.02)},');
    edit(9066, '0.95', '0.95*lab.cfg.volume/100');
    after(9741, 'if(!G.rescue){if(G.paused)resumeGame();lab.askReset();return;}');
    edit(3209, 'G.pieces.length', '(G.pieces.length||G.mode==="play")');
  }
  edit(10463, 'if (lost', 'if(document.hidden)return; if (lost');
  edit(
    10464,
    'if (!G.paused) tick(dt);',
    'if(lab.drawPreview(dt))return;if(!G.paused){const time=dt*lab.speed(),n=Math.max(1,Math.ceil(time/.042));for(let i=0;i<n;i++)tick(time/n);lab.frame(dt)}',
  );
  after(5062, `if(!G.rescue)$('#cutN').textContent='∞';`);
  edit(10474, 'tick(1 / fps);', '{tick(1/fps);lab.frame(1/fps)}');
  after(430, '<style>' + file('style.css') + '</style>');
  after(
    10466,
    'const lab=window.lab=(()=>{const sandbox=' +
      box +
      ';\n' +
      ['model.js', 'records.js', 'core.js', 'engine.js', 'actors.js', 'ko.js', 'ui.js', 'editor.js']
        .filter((name) => box || name !== 'editor.js')
        .map(file)
        .join('\n') +
      '\nreturn api;})();',
  );
  return lines.join('\n');
};
