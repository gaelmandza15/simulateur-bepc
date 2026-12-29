import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import config from './config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = config.dataDir || path.join(__dirname, '..', 'data');
mkdirSync(dataDir, { recursive: true });

const db = new DatabaseSync(path.join(dataDir, 'simulateur.db'));

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    email         TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name     TEXT NOT NULL,
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS simulations (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id       INTEGER NOT NULL,
    type          TEXT NOT NULL DEFAULT 'full',       -- 'full' | 'subject'
    subject_key   TEXT,                                -- renseigné si type = 'subject'
    status        TEXT NOT NULL DEFAULT 'in_progress', -- 'in_progress' | 'completed'
    result_json   TEXT,                                -- diagnostic IA mis en cache
    created_at    TEXT NOT NULL DEFAULT (datetime('now')),
    completed_at  TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS exams (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    simulation_id  INTEGER NOT NULL,
    subject_key    TEXT NOT NULL,
    status         TEXT NOT NULL DEFAULT 'pending',    -- 'pending' | 'generated' | 'completed'
    questions_json TEXT,                               -- questions complètes (avec corrigés)
    answers_json   TEXT,                               -- réponses de l'élève
    grading_json   TEXT,                               -- correction détaillée
    score20        REAL,                               -- note sur 20
    started_at     TEXT,
    submitted_at   TEXT,
    FOREIGN KEY (simulation_id) REFERENCES simulations(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_simulations_user ON simulations(user_id);
  CREATE INDEX IF NOT EXISTS idx_exams_simulation ON exams(simulation_id);
`);

export default db;
