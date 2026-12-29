import 'dotenv/config';

function int(value, fallback) {
  const n = parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
}

function float(value, fallback) {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : fallback;
}

const config = {
  port: int(process.env.PORT, 4000),
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  ai: {
    provider: (process.env.AI_PROVIDER || 'openai').toLowerCase(),
    apiKey: process.env.AI_API_KEY || '',
    baseUrl: process.env.AI_BASE_URL || '',
    model: process.env.AI_MODEL || '',
    // Délai max d'un appel IA. Doit rester sous la limite de la fonction
    // serverless Vercel (60 s) pour laisser le temps au repli (banque/heuristique).
    timeoutMs: int(process.env.AI_TIMEOUT_MS, 45000),
  },
  questionsPerSubject: int(process.env.QUESTIONS_PER_SUBJECT, 5),
  passMark: float(process.env.PASS_MARK, 10),
  // Supabase (base de données + authentification).
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabasePublishableKey: process.env.SUPABASE_PUBLISHABLE_KEY || '',
  // Clé service_role (secret) : utilisée uniquement par le webhook pour
  // activer un abonnement sans jeton utilisateur. Optionnelle.
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  // SasPay (paiements mobile money / carte).
  saspay: {
    apiKey: process.env.SASPAY_API_KEY || '',
    baseUrl: process.env.SASPAY_API_BASE || 'https://api.saspay.me/api/v1',
    webhookSecret: process.env.SASPAY_WEBHOOK_SECRET || '',
  },
  // URL publique de l'app (utilisée comme return_url après paiement).
  appUrl: (process.env.APP_URL || '').replace(/\/$/, ''),
};

export default config;
