import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getSubject } from '../data/program.js';
import {
  createSimulation,
  getSimulation,
  getExams,
  listSimulations,
  computeResult,
  areAllExamsCompleted,
} from '../services/simulation.js';
import {
  getSubscription,
  resolvePlan,
  getUsage,
  quotaInfo,
  canStart,
  gateResult,
} from '../services/billing.js';

const router = Router();
router.use(requireAuth);

// Liste les simulations de l'utilisateur.
router.get('/', async (req, res, next) => {
  try {
    res.json({ simulations: await listSimulations(req.supabase) });
  } catch (err) {
    next(err);
  }
});

// Démarre une nouvelle simulation (complète ou sur une matière),
// en respectant le quota de l'offre de l'utilisateur.
router.post('/', async (req, res, next) => {
  try {
    const type = req.body?.type === 'subject' ? 'subject' : 'full';
    let subjectKey = null;

    if (type === 'subject') {
      subjectKey = String(req.body?.subject || '');
      if (!getSubject(subjectKey)) {
        return res.status(400).json({ error: 'Matière invalide.' });
      }
    }

    const subscription = await getSubscription(req.supabase, req.user.id);
    const { plan } = resolvePlan(subscription);
    const usage = await getUsage(req.supabase, plan);
    const quota = quotaInfo(plan, usage);

    const gate = canStart(quota, type);
    if (!gate.ok) {
      return res.status(402).json({
        error: gate.message,
        code: gate.code === 'quota' ? 'quota_exceeded' : 'simulation_in_progress',
        quota,
      });
    }

    const id = await createSimulation(req.supabase, req.user.id, type, subjectKey);
    res.status(201).json({ id, type, subject_key: subjectKey });
  } catch (err) {
    next(err);
  }
});

// Détail d'une simulation (avec l'état de chaque épreuve).
router.get('/:id', async (req, res, next) => {
  try {
    const sim = await getSimulation(req.supabase, Number(req.params.id));
    if (!sim) return res.status(404).json({ error: 'Simulation introuvable.' });

    const rows = await getExams(req.supabase, sim.id);
    const exams = rows.map((e) => {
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

    const subscription = await getSubscription(req.supabase, req.user.id);
    const { plan } = resolvePlan(subscription);
    const result = sim.result_json ? gateResult(JSON.parse(sim.result_json), plan) : null;
    res.json({ simulation: sim, exams, result });
  } catch (err) {
    next(err);
  }
});

// Calcule le résultat final et le diagnostic (IA) d'une simulation terminée.
router.get('/:id/result', async (req, res, next) => {
  try {
    const sim = await getSimulation(req.supabase, Number(req.params.id));
    if (!sim) return res.status(404).json({ error: 'Simulation introuvable.' });

    if (!(await areAllExamsCompleted(req.supabase, sim.id))) {
      const rows = await getExams(req.supabase, sim.id);
      return res.status(400).json({
        error: 'Toutes les épreuves ne sont pas encore terminées.',
        exams_done: rows.filter((e) => e.status === 'completed').length,
        exams_total: rows.length,
      });
    }

    const result = await computeResult(req.supabase, sim.id);
    const subscription = await getSubscription(req.supabase, req.user.id);
    const { plan } = resolvePlan(subscription);
    res.json({ result: gateResult(result, plan) });
  } catch (err) {
    next(err);
  }
});

export default router;
