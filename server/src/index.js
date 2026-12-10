import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { initDatabase } from './db.js';
import { publicRouter } from './routes/public.js';
import { adminRouter } from './routes/admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4000);

initDatabase();

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static uploaded assets (seed artwork + user uploads)
const defaultUploadsDir = path.resolve(__dirname, '../uploads');
const uploadsDir = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : defaultUploadsDir;
fs.mkdirSync(uploadsDir, { recursive: true });

// Transparently serve pre-compressed .webp when supported by the browser
app.use('/uploads', (req, res, next) => {
  if (
    (req.method === 'GET' || req.method === 'HEAD') &&
    /\.(png|jpe?g)$/i.test(req.path) &&
    String(req.headers.accept || '').includes('image/webp')
  ) {
    const relPath = req.path.replace(/^\/+/, '');
    const webpRel = relPath.replace(/\.(png|jpe?g)$/i, '.webp');
    const candidates = [
      path.join(uploadsDir, webpRel),
      path.join(defaultUploadsDir, webpRel),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        res.setHeader('Vary', 'Accept');
        res.setHeader('Cache-Control', 'public, max-age=2592000');
        res.type('image/webp');
        return res.sendFile(candidate);
      }
    }
  }
  next();
});

app.use('/uploads', express.static(uploadsDir, { maxAge: '30d' }));
if (uploadsDir !== defaultUploadsDir) {
  app.use('/uploads/seed', express.static(path.join(defaultUploadsDir, 'seed'), { maxAge: '30d' }));
}

// Prevent reverse-proxy (SiteGround NGINX Dynamic Cache) & browser caching on dynamic API endpoints
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'stampsbox-storefront-api', time: new Date().toISOString() });
});

// Public Storefront & PayPal API
app.use('/api', publicRouter);

// Admin CMS & Management API
app.use('/api/admin', adminRouter);

// Serve built frontend in production if client/dist exists
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(
    '/assets',
    express.static(path.join(clientDist, 'assets'), { maxAge: '1y', immutable: true })
  );
  app.use(express.static(clientDist, { maxAge: '1h', index: false }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`StampsBox Storefront API running on http://localhost:${PORT}`);
});
