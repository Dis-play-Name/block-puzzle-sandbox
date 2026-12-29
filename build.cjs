const fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto');
const pin = require('./upstream.json');
const [source, output, profile = 'integrated'] = process.argv.slice(2);
if (!source || !output || !['integrated', 'fan', 'unlimited', 'original'].includes(profile))
  throw Error('node build.cjs SOURCE EMPTY_OUTPUT [integrated|fan|unlimited|original]');
if (fs.existsSync(output) && fs.readdirSync(output).length) throw Error('Choose a new output directory');
const modes =
  profile === 'original'
    ? ['Original']
    : profile === 'unlimited'
      ? ['Original', 'Unlimited']
      : ['Original', 'Unlimited', 'Sandbox'];
const entry = profile === 'fan' ? 'Sandbox' : 'Original';
const routes = modes.map((mode) => (entry === mode ? 'index.html' : mode.toLowerCase() + '.html'));
const assets = {};
for (const [name, id] of Object.entries(pin.files)) {
  if (name.startsWith('tools/')) continue;
  const src = path.join(source, name);
  if (name.endsWith('.mp3') && !fs.existsSync(src)) continue;
  let bytes = fs.readFileSync(src);
  if (/\.(html|js|md)$/.test(name)) bytes = Buffer.from(bytes.toString('utf8').replaceAll('\r\n', '\n'));
  if (
    crypto
      .createHash('sha1')
      .update('blob ' + bytes.length + '\0')
      .update(bytes)
      .digest('hex') !== id
  )
    throw Error('Unexpected source ' + name + ' at ' + pin.commit);
  assets[name] = bytes;
}
fs.mkdirSync(output, { recursive: true });
const write = (name, body) => fs.writeFileSync(path.join(output, name), body);
for (const [name, data] of Object.entries(assets))
  if (!['index.html', 'bin.js', 'utopia.html'].includes(name)) write(name, data);
function replace(s, from, to) {
  if (!s.includes(from)) throw Error('Missing anchor ' + from);
  return s.replace(from, () => to);
}
function local(html) {
  const start = html.indexOf('<script>/* 한국에는');
  const end = html.indexOf('</script>', start);
  if (start < 0 || end < 0) throw Error('Region bootstrap changed');
  return html.slice(0, start) + '<script src="edition.js"></script>' + html.slice(end + 9);
}
const moduleSource = (name) =>
  fs.readFileSync(path.join(__dirname, 'src', name), 'utf8').replaceAll('\r\n', '\n');
write('edition.js', moduleSource('edition.js'));
for (const [i, mode] of modes.entries()) {
  const tag = mode.toLowerCase();
  const prefix = 'workshop.' + profile + '.' + tag + '.';
  const isolate = (s) =>
    s
      .replace(/(['"])bp\.(?!language)/g, (_, q) => q + prefix + 'bp.')
      .replaceAll("'workshop.v1'", "'" + prefix + "v1'");
  const bin = 'bin-' + tag + '.js',
    world = 'utopia-' + tag + '.html';
  let html = assets['index.html'].toString();
  if (mode !== 'Original') {
    html = require('./patch.cjs')(html, mode);
    html = replace(html, "'http://127.0.0.1:' + (41710 + i)", JSON.stringify(routes) + '[i]');
    if (modes.length === 2)
      html = replace(html, "['Original', 'Unlimited', 'Sandbox']", "['Original', 'Unlimited']");
  } else if (modes.length > 1) {
    const menu = moduleSource('entry.js');
    html = replace(
      html,
      '</body>',
      '<script>(' + menu + ')(' + JSON.stringify(routes) + ')</script></body>',
    );
  }
  html = replace(local(html), 'bin.js?v=24', bin + '?v=24');
  html = replace(html, 'utopia.html?v=29', world + '?v=29');
  let side = local(assets['utopia.html'].toString());
  if (!assets['joy-78-a4414d.mp3']) {
    side = replace(side, 'if(on && !navigator.connection?.saveData)fetchTrack();', '');
    side = replace(side, 'if (loading || !ctx || !on || Date.now()<retry) return;', 'return;');
  }
  write(routes[i], isolate(html));
  const rounds = assets['bin.js'].toString();
  write(bin, isolate(mode === 'Original' ? rounds : require('./bin-patch.cjs')(rounds)));
  write(world, isolate(side));
}
write(
  'NOTICE.txt',
  'Block Puzzle by 혐규 (aaffffffffff123-lang)\nhttps://github.com/aaffffffffff123-lang/block-puzzle\n' +
    pin.commit +
    '\nUnofficial free mod. Private evaluation. See CREDITS.md and embedded notices.\n',
);
