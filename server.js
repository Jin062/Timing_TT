import express from 'express';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const publicDir = path.join(__dirname, 'public');

const COMPRESSIBLE = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'application/javascript; charset=utf-8'],
  ['.mjs', 'application/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.webmanifest', 'application/manifest+json; charset=utf-8'],
  ['.svg', 'image/svg+xml; charset=utf-8'],
  ['.txt', 'text/plain; charset=utf-8'],
]);

const GZIP_CACHE = new Map();
const GZIP_MAX_ENTRIES = 48;

function cacheControlFor(rel) {
  if (rel === 'index.html' || rel === 'version.json' || rel === 'sw.js' || rel.startsWith('css/')) {
    return 'no-cache';
  }
  if (rel.startsWith('vendor/')) {
    return 'public, max-age=31536000, immutable';
  }
  if (rel.startsWith('fonts/') || rel.startsWith('kits/') || rel.startsWith('icons/') || rel.startsWith('story/') || rel.startsWith('bs/') || rel.startsWith('start/')) {
    return 'public, max-age=604800';
  }
  if (rel.startsWith('audio/') || rel.startsWith('clips/')) {
    return 'public, max-age=86400';
  }
  return 'public, max-age=3600';
}

function getGzipped(filePath) {
  const stat = fs.statSync(filePath);
  const key = filePath;
  const hit = GZIP_CACHE.get(key);
  if (hit && hit.mtimeMs === stat.mtimeMs && hit.size === stat.size) {
    return hit;
  }
  const raw = fs.readFileSync(filePath);
  const gz = zlib.gzipSync(raw, { level: 6 });
  const entry = { mtimeMs: stat.mtimeMs, size: stat.size, gz };
  if (GZIP_CACHE.size >= GZIP_MAX_ENTRIES) {
    const oldest = GZIP_CACHE.keys().next().value;
    if (oldest) GZIP_CACHE.delete(oldest);
  }
  GZIP_CACHE.set(key, entry);
  return entry;
}

function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

app.use((_req, res, next) => {
  setSecurityHeaders(res);
  next();
});

app.get('/api/health', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ ok: true, ts: Date.now() });
});

app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  const accept = req.headers['accept-encoding'] || '';
  if (!/\bgzip\b/i.test(accept)) return next();

  const reqPath = req.path === '/' ? '/index.html' : req.path;
  const ext = path.extname(reqPath).toLowerCase();
  const mime = COMPRESSIBLE.get(ext);
  if (!mime) return next();

  const safeRel = path.normalize(reqPath).replace(/^(\.\.(\/|\\|$))+/, '');
  const full = path.join(publicDir, safeRel);
  if (!full.startsWith(publicDir + path.sep) && full !== path.join(publicDir, 'index.html')) {
    return next();
  }
  try {
    if (!fs.existsSync(full) || !fs.statSync(full).isFile()) return next();
    const stat = fs.statSync(full);
    if (stat.size < 1024) return next();
    const rel = path.relative(publicDir, full).replace(/\\/g, '/');
    const { gz } = getGzipped(full);
    res.setHeader('Content-Type', mime);
    res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Vary', 'Accept-Encoding');
    res.setHeader('Cache-Control', cacheControlFor(rel));
    res.setHeader('Content-Length', String(gz.length));
    if (req.method === 'HEAD') return res.status(200).end();
    return res.status(200).send(gz);
  } catch {
    return next();
  }
});

app.use(
  express.static(publicDir, {
    setHeaders(res, filePath) {
      const rel = path.relative(publicDir, filePath).replace(/\\/g, '/');
      res.setHeader('Cache-Control', cacheControlFor(rel));
    },
  })
);

app.get('/', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(publicDir, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Server running at http://${HOST}:${PORT}`);
});
