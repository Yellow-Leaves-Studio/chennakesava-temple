// A tiny local file server for looking at the mockup: node serve.cjs, then open http://localhost:4331/redesign/3d/
const http = require('http'), fs = require('fs'), path = require('path'), root = path.resolve(__dirname, '../..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png' };
http.createServer((q, r) => {
  let f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (f !== root && !f.startsWith(root + path.sep)) { r.writeHead(403).end(); return; }
  if (f.endsWith(path.sep)) f += 'index.html';
  fs.readFile(f, (e, d) => e ? r.writeHead(404).end('Not found') : r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Content-Length': d.length, 'Cache-Control': 'no-store' }).end(d));
}).listen(4331, '127.0.0.1', () => console.log('http://localhost:4331/redesign/3d/'));
