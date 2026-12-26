import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const publicDir = path.join(__dirname, 'public');

app.use(
  express.static(publicDir, {
    setHeaders(res, filePath) {
      const rel = path.relative(publicDir, filePath).replace(/\\/g, '/');
      if (rel === 'index.html' || rel === 'version.json' || rel === 'sw.js') {
        res.setHeader('Cache-Control', 'no-cache');
      } else if (rel.startsWith('vendor/')) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else if (rel.startsWith('fonts/')) {
        res.setHeader('Cache-Control', 'public, max-age=604800');
      } else if (rel.startsWith('audio/')) {
        res.setHeader('Cache-Control', 'public, max-age=86400');
      }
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
