const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(process.argv[2] || 'playable');
const port = Number(process.argv[3] || 41713);
const host = '127.0.0.1:' + port;
const types = {
  '.js': 'application/javascript',
  '.png': 'image/png',
  '.html': 'text/html; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.md': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};
const assets = new Map();
if (!fs.existsSync(path.join(root, 'NOTICE.txt'))) throw Error('Select a generated preview directory');
for (const name of fs.readdirSync(root)) {
  const type = types[path.extname(name)];
  if (type && /^[\w.-]+$/.test(name))
    assets.set('/' + name, { type, bytes: fs.readFileSync(path.join(root, name)) });
}
http
  .createServer((req, res) => {
    if (req.headers.host !== host || !['GET', 'HEAD'].includes(req.method)) return res.writeHead(403).end();
    const route = req.url.split('?')[0];
    const item = assets.get(route === '/' ? '/index.html' : route);
    if (!item) return res.writeHead(404).end();
    res.writeHead(200, {
      'Content-Type': item.type,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(item.bytes);
  })
  .listen(port, '127.0.0.1', () => console.log('http://' + host + '/'));
