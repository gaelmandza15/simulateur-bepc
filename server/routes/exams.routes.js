import { Router } from 'express';
import db from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { getSubject } from '../data/program.js';
import { generateQuestions, sanitizeQuestions } from '../services/generator.js';
import { gradeExam, computeScore20 } from '../services/grading.js';

const router = Router();
router.use(requireAuth);

// Vérifie qu'une épreuve appartient à l'utilisateur connecté.
function getOwnedExam(examId, userId) {
  return db
    .prepare(
      `SELECT e.*, s.user_id, s.id AS sim_id
       FROM exams e JOIN simulations s ON s.id = e.simulation_id
       WHERE e.id = ?`,
    )
    .get(examId);
}

function invalidateSimulation(simId) {
  db.prepare(
    "UPDATE simulations SET status = 'in_progress', result_json = NULL, completed_at = NULL WHERE id = ?",
  ).run(simId);
}

// Génère (ou régénère) les questions d'une épreuve via l'IA.
router.post('/:id/generate', async (req, res) => {
  const exam = getOwnedExam(Number(req.params.id), req.userId);
  if (!exam) return res.status(404).json({ error: 'Épreuve introuvable.' });
  if (Number(exam.user_id) !== req.userId) return res.status(403).json({ error: 'Accès refusé.' });

  const subject = getSubject(exam.subject_key);
  try {
    const { questions, source } = await generateQuestions(exam.subject_key);

    db.prepare(
      `UPDATE exams SET questions_json = ?, answers_json = NULL, grading_json = NULL,
       score20 = NULL, status = 'generated', started_at = datetime('now'), submitted_at = NULL
       WHERE id = ?`,
    ).run(JSON.stringify(questions), exam.id);

    invalidateSimulation(exam.sim_id);

    res.json({
      id: exam.id,
      subject_key: exam.subject_key,
      subject_name: subject?.name,
      coeff: subject?.coeff,
      durationSec: subject?.durationSec,
      questions: sanitizeQuestions(questions),
      source,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Échec de la génération de l'épreuve." });
  }
});

// Récupère une épreuve (questions sans corrigés, réponses éventuelles).
router.get('/:id', (req, res) => {
  const exam = getOwnedExam(Number(req.params.id), req.userId);
  if (!exam) return res.status(404).json({ error: 'Épreuve introuvable.' });
  if (Number(exam.user_id) !== req.userId) return res.status(403).json({ error: 'Accès refusé.' });

  const subject = getSubject(exam.subject_key);
  const questions = exam.questions_json ? JSON.parse(exam.questions_json) : [];
  const answers = exam.answers_json ? JSON.parse(exam.answers_json) : null;
  const grading = exam.grading_json ? JSON.parse(exam.grading_json) : null;

  res.json({
    id: exam.id,
    subject_key: exam.subject_key,
    subject_name: subject?.name,
    coeff: subject?.coeff,
    durationSec: subject?.durationSec,
    status: exam.status,
    score20: exam.score20 ?? null,
    questions: sanitizeQuestions(questions),
    answers,
    grading,
  });
});

// Sauvegarde la progression d'une épreuve (sans corriger) : permet de
// quitter l'épreuve et de la reprendre plus tard.
router.post('/:id/save', (req, res) => {
  const exam = getOwnedExam(Number(req.params.id), req.userId);
  if (!exam) return res.status(404).json({ error: 'Épreuve introuvable.' });
  if (Number(exam.user_id) !== req.userId) return res.status(403).json({ error: 'Accès refusé.' });
  if (exam.status === 'completed') return res.status(400).json({ error: 'Épreuve déjà corrigée.' });

  const questions = exam.questions_json ? JSON.parse(exam.questions_json) : [];
  if (questions.length === 0) return res.status(400).json({ error: "Épreuve non générée." });

  const rawAnswers = Array.isArray(req.body?.answers) ? req.body.answers : [];
  const answers = questions.map((q, i) => {
    const ans = rawAnswers[i];
    return q.type === 'mcq' ? (ans === null || ans === undefined ? null : Number(ans)) : String(ans ?? '');
  });

  db.prepare("UPDATE exams SET answers_json = ? WHERE id = ?").run(JSON.stringify(answers), exam.id);
  res.json({ ok: true });
});

// Soumet les réponses et déclenche la correction.
router.post('/:id/submit', async (req, res) => {
  const exam = getOwnedExam(Number(req.params.id), req.userId);
  if (!exam) return res.status(404).json({ error: 'Épreuve introuvable.' });
  if (Number(exam.user_id) !== req.userId) return res.status(403).json({ error: 'Accès refusé.' });

  if (exam.status === 'completed') {
    return res.status(400).json({ error: 'Cette épreuve a déjà été corrigée.' });
  }

  const questions = exam.questions_json ? JSON.parse(exam.questions_json) : [];
  if (questions.length === 0) {
    return res.status(400).json({ error: "L'épreuve n'a pas encore été générée." });
  }

  const rawAnswers = Array.isArray(req.body?.answers) ? req.body.answers : [];
  const answers = questions.map((q, i) => {
    const ans = rawAnswers[i];
    return q.type === 'mcq' ? (ans === null || ans === undefined ? null : Number(ans)) : String(ans ?? '');
  });

  const subject = getSubject(exam.subject_key);
  let grading;
  try {
    grading = await gradeExam(exam.subject_key, questions, answers);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Erreur lors de la correction.' });
  }

  const score20 = computeScore20(questions, grading);

  db.prepare(
    `UPDATE exams SET answers_json = ?, grading_json = ?, score20 = ?,
     status = 'completed', submitted_at = datetime('now') WHERE id = ?`,
  ).run(JSON.stringify(answers), JSON.stringify(grading), score20, exam.id);

  invalidateSimulation(exam.sim_id);

  res.json({
    id: exam.id,
    subject_key: exam.subject_key,
    subject_name: subject?.name,
    coeff: subject?.coeff,
    score20,
    grading,
  });
});

export default router;
