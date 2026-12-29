// Bin rounds are loaded separately from the main campaign.
module.exports = function patchBin(source) {
  function edit(from, to) {
    const i = source.indexOf(from);
    if (i < 0 || i !== source.lastIndexOf(from)) throw Error('Unexpected bin anchor ' + from);
    source = source.replace(from, () => to);
  }
  edit(
    'function restartRescue() {',
    `
function canChooseRound() {
  return G.rescue?.phase==='play' && G.mode==='play' && !G.cut && !G.hold && !G.dropping && !G.pieces.some(p=>p.state==='tween');
}
function chooseRound(n) {
  if (!canChooseRound() || !Number.isInteger(n) || n<1 || (n>1000 && n!==nextBinLevel()) || n===G.rescue.T) return;
  restartRescue();
  G.rescue.jump=n;
}
function restartRescue() {`,
  );
  edit('return { calls, ageSurface,', 'return { chooseRound, canChooseRound, calls, ageSurface,');
  edit(
    "} else if (ph === 'reset') {",
    `} else if (ph === 'reset') {
    if(R.jump && R.t>0.24) {
      const n=R.jump;
      delete R.jump;
      GTIMERS.length=0;
      engine.clearSceneParticles();
      nextRound(R,n);
      showOutside(false);
      setCam(stageCamHigh());
      camMove(G.camGame,1.4,smoother);
      fadeTo(0,null,0.35);
      R.phase='fall'; R.t=0; R.quick=true;
      return;
    }`,
  );
  // Only consecutive wins can extend the native tile list. A practice tile
  // belongs to the kiln animation and never enters the saved tile cache.
  edit(
    'TILES.list.push(R.rec);\n  saveTiles();\n  R.tileIndex = Math.min(TILES.list.length - 1,',
    `if (!R.practice) {
    TILES.list.push(R.rec);
    saveTiles();
  }
  R.tileIndex = Math.min(TILES.list.length - (R.practice ? 0 : 1),`,
  );
  edit(
    'function tileMesh(k) {\n  const rec = TILES.list[k],',
    'function tileMesh(k, temporary) {\n  const rec = temporary || TILES.list[k],',
  );
  edit('TILES.meshes[k] = mesh;', 'if (!temporary) TILES.meshes[k] = mesh;');
  edit(
    'R.newTile = tileMesh(R.tileIndex);',
    'R.newTile = tileMesh(R.tileIndex, R.practice ? R.rec : null);',
  );
  edit('markSeen(); R.phase', 'if (!R.practice) markSeen(); R.phase');
  edit('function nextRound(R) {', 'function nextRound(R,target) {');
  edit(
    'const T = TILES.list.length + 1;\n  Object.assign(R, { T, K:',
    `if (R.practice && R.newTile) {
    TILES.group.remove(R.newTile);
    R.newTile.userData.tex.dispose();
    R.newTile.userData.top.dispose();
  }
  const T = target ?? (R.practice ? R.T + 1 : nextBinLevel());
  R.practice = T !== nextBinLevel();
  Object.assign(R, { T, K:`,
  );
  return source;
};
