import db from '../db.js';
import { SUBJECTS, getSubject } from '../data/program.js';
import { computeGlobal, buildAnalysis } from './analysis.js';

// =====================================================================
//  Orchestration des simulations : création, calcul du résultat, cache.
// =====================================================================

export function createSimulation(userId, type = 'full', subjectKey = null) {
  const info = db
    .prepare('INSERT INTO simulations (user_id, type, subject_key) VALUES (?, ?, ?)')
    .run(userId, type, subjectKey);
  const simId = Number(info.lastInsertRowid);

  const keys =
    type === 'subject' && subjectKey ? [subjectKey] : SUBJECTS.map((s) => s.key);
  const insertExam = db.prepare(
    'INSERT INTO exams (simulation_id, subject_key) VALUES (?, ?)',
  );
  for (const key of keys) insertExam.run(simId, key);

  return simId;
}

export function getSimulation(simId, userId) {
  const sim = db
    .prepare('SELECT * FROM simulations WHERE id = ? AND user_id = ?')
    .get(simId, userId);
  return sim || null;
}

function getExams(simId) {
  return db.prepare('SELECT * FROM exams WHERE simulation_id = ? ORDER BY id ASC').all(simId);
}

export function areAllExamsCompleted(simId) {
  const rows = getExams(simId);
  return rows.length > 0 && rows.every((r) => r.status === 'completed');
}

// Assemble le relevé détaillé par matière (pour le diagnostic).
function buildSubjectResults(exams) {
  return exams.map((exam) => {
    const subject = getSubject(exam.subject_key);
    const questions = exam.questions_json ? JSON.parse(exam.questions_json) : [];
    const grading = exam.grading_json ? JSON.parse(exam.grading_json) : [];
    const details = grading.map((g) => {
      const q = questions[g.index] || {};
      return { topic: q.topic || subject?.name || 'Chapitre', correct: !!g.correct, explanation: g.feedback || q.explanation || '' };
    });

    return {
      key: subject.key,
      name: subject.name,
      coeff: subject.coeff,
      whyImportant: subject.whyImportant,
      score20: exam.score20 ?? 0,
      details,
    };
  });
}

// Calcule (ou recharge depuis le cache) le résultat complet d'une simulation.
export async function computeResult(simId) {
  const sim = db.prepare('SELECT * FROM simulations WHERE id = ?').get(simId);
  if (!sim) throw new Error('Simulation introuvable');

  if (sim.status === 'completed' && sim.result_json) {
    return JSON.parse(sim.result_json);
  }

  const exams = getExams(simId);
  const subjectResults = buildSubjectResults(exams);
  const global = computeGlobal(subjectResults);
  const analysis = await buildAnalysis(subjectResults);

  const result = {
    id: sim.id,
    type: sim.type,
    subject_key: sim.subject_key,
    status: 'completed',
    created_at: sim.created_at,
    completed_at: sim.completed_at,
    ...global,
    subjects: subjectResults.map((r) => ({
      key: r.key,
      name: r.name,
      coeff: r.coeff,
      score20: r.score20,
      weighted: Math.round(r.score20 * r.coeff * 100) / 100,
      maxPoints: r.coeff * 20,
    })),
    analysis,
  };

  db.prepare(
    "UPDATE simulations SET status = 'completed', completed_at = datetime('now'), result_json = ? WHERE id = ?",
  ).run(JSON.stringify(result), simId);

  return result;
}

export function listSimulations(userId) {
  const rows = db
    .prepare('SELECT * FROM simulations WHERE user_id = ? ORDER BY id DESC LIMIT 100')
    .all(userId);

  return rows.map((sim) => {
    const exams = getExams(sim.id);
    const doneCount = exams.filter((e) => e.status === 'completed').length;
    let avg = null;
    let verdict = null;
    if (sim.result_json) {
      const parsed = JSON.parse(sim.result_json);
      avg = parsed.avg;
      verdict = parsed.verdict;
    }
    return {
      id: sim.id,
      type: sim.type,
      subject_key: sim.subject_key,
      subject_name: sim.subject_key ? getSubject(sim.subject_key)?.name || null : null,
      status: sim.status,
      created_at: sim.created_at,
      completed_at: sim.completed_at,
      exams_total: exams.length,
      exams_done: doneCount,
      avg,
      verdict,
    };
  });
}
