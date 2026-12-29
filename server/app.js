import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import config from './config.js';
import authRoutes from './routes/auth.routes.js';
import simulationsRoutes from './routes/simulations.routes.js';
import examsRoutes from './routes/exams.routes.js';
import billingRoutes from './routes/billing.routes.js';
import { getSubjectPublic } from './data/program.js';
import { aiAvailable } from './services/ai.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, '..', 'public');

// Construit l'application Express (sans écouter de port : utilisée par le
// serveur local classique et par la fonction serverless Vercel).
export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);
  // Le webhook SasPay a besoin du corps brut (pour la signature HMAC).
  app.use('/api/billing/webhook', express.raw({ type: '*/*' }));
  app.use((req, res, next) => {
    if (req.body && Buffer.isBuffer(req.body)) {
      req.bodyRaw = req.body.toString('utf8');
      req.body = {};
    }
    next();
  });
  app.use(express.json({ limit: '1mb' }));

  // --- Limiteur de débit simple (en mémoire) pour les routes d'auth ---
  const hits = new Map();
  function rateLimit(max, windowMs) {
    return (req, res, next) => {
      const ip = req.ip || req.socket?.remoteAddress || 'unknown';
      const now = Date.now();
      let entry = hits.get(ip);
      if (!entry || now > entry.resetAt) {
        entry = { count: 0, resetAt: now + windowMs };
        hits.set(ip, entry);
      }
      entry.count++;
      if (entry.count > max) {
        return res.status(429).json({ error: 'Trop de requêtes. Réessaie dans quelques minutes.' });
      }
      next();
    };
  }

  // --- API ---
  app.use('/api/auth', rateLimit(30, 10 * 60 * 1000), authRoutes);
  app.use('/api/simulations', simulationsRoutes);
  app.use('/api/exams', examsRoutes);
  app.use('/api/billing', billingRoutes);

  // Configuration publique Supabase pour le frontend (URL + clé publishable,
  // qui sont par nature publiques). Générée en JS pour être chargée avant api.js.
  app.get('/api/config.js', (req, res) => {
    res.type('application/javascript').send(
      `window.__SUPABASE_CONFIG__ = ${JSON.stringify({
        url: config.supabaseUrl,
        publishableKey: config.supabasePublishableKey,
      })};`,
    );
  });

  // Métadonnées publiques (matières, barème, mode IA).
  app.get('/api/meta', (req, res) => {
    res.json({
      subjects: getSubjectPublic(),
      passMark: config.passMark,
      questionsPerSubject: config.questionsPerSubject,
      aiEnabled: aiAvailable(),
    });
  });

  // --- Fichiers statiques (frontend mobile-first) ---
  // En local : Express sert public/. Sur Vercel : le CDN sert public/ et seules
  // les routes /api/* arrivent dans cette fonction.
  app.use(express.static(publicDir, { index: 'index.html', maxAge: '1h' }));

  // Route de repli SPA (toutes les routes non-API renvoient l'index).
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(publicDir, 'index.html'));
  });

  // --- Gestionnaire d'erreurs ---
  app.use((err, req, res, next) => {
    console.error(err);
    if (res.headersSent) return next(err);
    res.status(500).json({ error: 'Erreur interne du serveur.' });
  });

  return app;
}
