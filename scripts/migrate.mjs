// Applique les fichiers SQL de supabase/migrations/ à la base Supabase distante.
// Usage : node scripts/migrate.mjs
import 'dotenv/config';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.join(__dirname, '..', 'supabase', 'migrations');
const connectionString = process.env.SUPABASE_DATABASE_URL;

if (!connectionString) {
  console.error('SUPABASE_DATABASE_URL manquant dans .env');
  process.exit(1);
}

const client = new pg.Client({ connectionString, ssl: { rejectUnauthorized: false } });
await client.connect();

const files = readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();
for (const file of files) {
  const sql = readFileSync(path.join(migrationsDir, file), 'utf8');
  console.log(`▶ ${file}`);
  try {
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('COMMIT');
    console.log(`  ✔ ${file} appliqué`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(`  ✘ ${file} : ${err.message}`);
    process.exitCode = 1;
    break;
  }
}

await client.end();
console.log(process.exitCode ? '❌ Échec de la migration' : '✅ Migrations appliquées');
