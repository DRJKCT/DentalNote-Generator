import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 4173);
const APP_DIR = fs.existsSync(path.join(__dirname, 'app'))
  ? path.join(__dirname, 'app')
  : path.join(__dirname, 'dist');
const TEMPLATES_DIR = path.join(__dirname, 'templates');
const DRAFTS_DIR = path.join(__dirname, 'drafts');

fs.mkdirSync(TEMPLATES_DIR, { recursive: true });
fs.mkdirSync(DRAFTS_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://127.0.0.1:${PORT}`);

  if (url.pathname === '/api/templates' && req.method === 'GET') {
    const files = fs.readdirSync(TEMPLATES_DIR).filter((f) => f.endsWith('.json'));
    const items = files.map((f) => JSON.parse(fs.readFileSync(path.join(TEMPLATES_DIR, f), 'utf8')));
    return sendJson(res, 200, items);
  }

  if (url.pathname === '/api/drafts' && req.method === 'GET') {
    const files = fs.readdirSync(DRAFTS_DIR).filter((f) => f.endsWith('.json'));
    const drafts = files.map((f) => JSON.parse(fs.readFileSync(path.join(DRAFTS_DIR, f), 'utf8')));
    return sendJson(res, 200, drafts);
  }

  if (url.pathname.startsWith('/api/drafts/') && req.method === 'PUT') {
    const id = url.pathname.replace('/api/drafts/', '').replace(/[^a-zA-Z0-9_-]/g, '');
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      const target = path.join(DRAFTS_DIR, `${id}.json`);
      const tmp = `${target}.tmp`;
      fs.writeFileSync(tmp, body, 'utf8');
      fs.renameSync(tmp, target); // Atomic write for safe USB portability
      sendJson(res, 200, { ok: true });
    });
    return;
  }

  if (url.pathname === '/api/shutdown' && req.method === 'POST') {
    sendJson(res, 200, { ok: true });
    setTimeout(() => process.exit(0), 100);
    return;
  }

  // Serve static compiled Vite UI
  const reqPath = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
  const safePath = path.normalize(reqPath).replace(/^(\.\.(\/|\\|$))+/, '');
  let filePath = path.join(APP_DIR, safePath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(APP_DIR, 'index.html');
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] ?? 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Dental Notes running at http://127.0.0.1:${PORT}`);
});
