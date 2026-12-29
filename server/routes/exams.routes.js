import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getSubject } from '../data/program.js';
import { generateQuestions, sanitizeQuestions } from '../services/generator.js';
import { gradeExam, computeScore20 } from '../services/grading.js';

const router = Router();
router.use(requireAuth);

// Récupère une épreuve de l'utilisateur connecté (la RLS garantit qu'il n'a
// accès qu'à ses propres lignes). Renvoie null si absente ou non autorisée.
async function getOwnedExam(supabase, examId) {
  const { data, error } = await supabase
    .from('exams')
    .select('*, simulations!inner(user_id)')
    .eq('id', examId)
    .maybeSingle();
  if (error) throw error;
  return data || null;
}

async function invalidateSimulation(supabase, simId) {
  const { error } = await supabase
    .from('simulations')
    .update({ status: 'in_progress', result_json: null, completed_at: null })
    .eq('id', simId);
  if (error) throw error;
}

// Génère (ou régénère) les questions d'une épreuve via l'IA.
router.post('/:id/generate', async (req, res, next) => {
  let exam;
  try {
    exam = await getOwnedExam(req.supabase, Number(req.params.id));
  } catch (err) {
    return next(err);
  }
  if (!exam) return res.status(404).json({ error: 'Épreuve introuvable.' });

  const subject = getSubject(exam.subject_key);
  try {
    const { questions, source } = await generateQuestions(exam.subject_key);

    const { error: e1 } = await req.supabase
      .from('exams')
      .update({
        questions_json: JSON.stringify(questions),
        answers_json: null,
        grading_json: null,
        score20: null,
        status: 'generated',
        started_at: new Date().toISOString(),
        submitted_at: null,
      })
      .eq('id', exam.id);
    if (e1) throw e1;

    await invalidateSimulation(req.supabase, exam.simulation_id);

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
router.get('/:id', async (req, res, next) => {
  try {
    const exam = await getOwnedExam(req.supabase, Number(req.params.id));
    if (!exam) return res.status(404).json({ error: 'Épreuve introuvable.' });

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
  } catch (err) {
    next(err);
  }
});

// Sauvegarde la progression d'une épreuve (sans corriger) : permet de
// quitter l'épreuve et de la reprendre plus tard.
router.post('/:id/save', async (req, res, next) => {
  try {
    const exam = await getOwnedExam(req.supabase, Number(req.params.id));
    if (!exam) return res.status(404).json({ error: 'Épreuve introuvable.' });
    if (exam.status === 'completed') return res.status(400).json({ error: 'Épreuve déjà corrigée.' });

    const questions = exam.questions_json ? JSON.parse(exam.questions_json) : [];
    if (questions.length === 0) return res.status(400).json({ error: 'Épreuve non générée.' });

    const rawAnswers = Array.isArray(req.body?.answers) ? req.body.answers : [];
    const answers = questions.map((q, i) => {
      const ans = rawAnswers[i];
      return q.type === 'mcq' ? (ans === null || ans === undefined ? null : Number(ans)) : String(ans ?? '');
    });

    const { error } = await req.supabase
      .from('exams')
      .update({ answers_json: JSON.stringify(answers) })
      .eq('id', exam.id);
    if (error) throw error;
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Soumet les réponses et déclenche la correction.
router.post('/:id/submit', async (req, res, next) => {
  try {
    const exam = await getOwnedExam(req.supabase, Number(req.params.id));
    if (!exam) return res.status(404).json({ error: 'Épreuve introuvable.' });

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

    const { error } = await req.supabase
      .from('exams')
      .update({
        answers_json: JSON.stringify(answers),
        grading_json: JSON.stringify(grading),
        score20,
        status: 'completed',
        submitted_at: new Date().toISOString(),
      })
      .eq('id', exam.id);
    if (error) throw error;

    await invalidateSimulation(req.supabase, exam.simulation_id);

    res.json({
      id: exam.id,
      subject_key: exam.subject_key,
      subject_name: subject?.name,
      coeff: subject?.coeff,
      score20,
      grading,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
