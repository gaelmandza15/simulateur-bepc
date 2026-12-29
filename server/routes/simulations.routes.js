import { Router } from 'express';
import db from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { getSubject, SUBJECTS } from '../data/program.js';
import {
  createSimulation,
  getSimulation,
  listSimulations,
  computeResult,
  areAllExamsCompleted,
} from '../services/simulation.js';

const router = Router();
router.use(requireAuth);

// Liste les simulations de l'utilisateur.
router.get('/', (req, res) => {
  res.json({ simulations: listSimulations(req.userId) });
});

// Démarre une nouvelle simulation (complète ou sur une matière).
router.post('/', (req, res) => {
  const type = req.body?.type === 'subject' ? 'subject' : 'full';
  let subjectKey = null;

  if (type === 'subject') {
    subjectKey = String(req.body?.subject || '');
    if (!getSubject(subjectKey)) {
      return res.status(400).json({ error: 'Matière invalide.' });
    }
  }

  const id = createSimulation(req.userId, type, subjectKey);
  res.status(201).json({ id, type, subject_key: subjectKey });
});

// Détail d'une simulation (avec l'état de chaque épreuve).
router.get('/:id', (req, res) => {
  const sim = getSimulation(Number(req.params.id), req.userId);
  if (!sim) return res.status(404).json({ error: 'Simulation introuvable.' });

  const exams = db
    .prepare('SELECT * FROM exams WHERE simulation_id = ? ORDER BY id ASC')
    .all(sim.id)
    .map((e) => {
      const subject = getSubject(e.subject_key);
      return {
        id: e.id,
        subject_key: e.subject_key,
        subject_name: subject?.name || e.subject_key,
        coeff: subject?.coeff || 0,
        durationSec: subject?.durationSec || 300,
        status: e.status,
        score20: e.score20 ?? null,
        questions_count: e.questions_json ? JSON.parse(e.questions_json).length : 0,
        submitted_at: e.submitted_at,
      };
    });

  let result = null;
  if (sim.result_json) result = JSON.parse(sim.result_json);

  res.json({ simulation: sim, exams, result });
});

// Calcule le résultat final et le diagnostic (IA) d'une simulation terminée.
router.get('/:id/result', async (req, res) => {
  const sim = getSimulation(Number(req.params.id), req.userId);
  if (!sim) return res.status(404).json({ error: 'Simulation introuvable.' });

  if (!areAllExamsCompleted(sim.id)) {
    return res.status(400).json({
      error: 'Toutes les épreuves ne sont pas encore terminées.',
      exams_done: db
        .prepare('SELECT COUNT(*) AS c FROM exams WHERE simulation_id = ? AND status = ?')
        .get(sim.id, 'completed').c,
      exams_total: SUBJECTS.length,
    });
  }

  try {
    const result = await computeResult(sim.id);
    res.json({ result });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur lors du calcul du résultat." });
  }
});

export default router;
