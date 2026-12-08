// node_desk_preview.mjs · the node desk prototype, served locally: public/ as it is, plus /api/world-state answered
// with two example nodes (atlas/node_desk_fixture.mjs). Never deployed; loopback only.
//   node atlas/node_desk_preview.mjs        → http://127.0.0.1:4321/openworld/?node-sample=1
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORLD } from './node_desk_fixture.mjs';
const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
export function serve(port = 0) {
  const s = createServer((req, res) => {
    try {
      let p = decodeURIComponent(new URL(req.url, 'http://local').pathname); if (p.endsWith('/')) { p += 'index.html'; }
      if (p === '/api/world-state') { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(WORLD)); return; }
      const f = resolve(PUBLIC, '.' + p); if (!f.startsWith(PUBLIC)) { res.writeHead(403); res.end(); return; }
      res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(readFileSync(f));
    } catch { res.writeHead(404); res.end(); }
  });
  return new Promise((r) => s.listen(port, '127.0.0.1', () => r(s)));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const s = await serve(+(process.env.PORT || 4321));
  console.log('Node desk prototype: http://127.0.0.1:' + s.address().port + '/openworld/?node-sample=1');
}
