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
  },
  questionsPerSubject: int(process.env.QUESTIONS_PER_SUBJECT, 5),
  passMark: float(process.env.PASS_MARK, 10),
  // Dossier où est stockée la base SQLite. En production, pointer vers un
  // volume persistant (ex. DATA_DIR=/data sur Railway/Render).
  dataDir: process.env.DATA_DIR || '',
  // Supabase (base de données + authentification).
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabasePublishableKey: process.env.SUPABASE_PUBLISHABLE_KEY || '',
};

export default config;
