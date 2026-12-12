// Tiny static server for playing CHART & CURRENT locally (Node 22, no deps).
//   node serve.ts [port]   then open http://localhost:8080/game/

import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.argv[2]) || 8080;
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
};

createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  let filePath = normalize(join(here, urlPath));
  if (!filePath.startsWith(here)) { res.writeHead(403).end('forbidden'); return; }
  if (existsSync(filePath) && statSync(filePath).isDirectory()) filePath = join(filePath, 'index.html');
  if (!existsSync(filePath)) { res.writeHead(404).end('not found'); return; }
  res.writeHead(200, { 'content-type': types[extname(filePath)] ?? 'application/octet-stream' });
  res.end(readFileSync(filePath));
}).listen(port, () => {
  console.log(`CHART & CURRENT at http://localhost:${port}/game/`);
});
