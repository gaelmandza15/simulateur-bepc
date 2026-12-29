import { SUBJECTS, getSubject } from '../data/program.js';
import { computeGlobal, buildAnalysis } from './analysis.js';

// =====================================================================
//  Orchestration des simulations — données stockées dans Supabase (Postgres),
//  accès limité par Row Level Security (chaque utilisateur voit ses lignes).
// =====================================================================

export async function createSimulation(supabase, userId, type = 'full', subjectKey = null) {
  const { data, error } = await supabase
    .from('simulations')
    .insert({ user_id: userId, type, subject_key: subjectKey })
    .select('id')
    .single();
  if (error) throw error;
  const simId = data.id;

  const keys = type === 'subject' && subjectKey ? [subjectKey] : SUBJECTS.map((s) => s.key);
  for (const key of keys) {
    const { error: e } = await supabase.from('exams').insert({ simulation_id: simId, subject_key: key });
    if (e) throw e;
  }
  return simId;
}

export async function getSimulation(supabase, simId) {
  const { data, error } = await supabase
    .from('simulations')
    .select('*')
    .eq('id', simId)
    .maybeSingle();
  if (error) throw error;
  return data || null; // RLS : null si la ligne n'appartient pas à l'utilisateur
}

export async function getExams(supabase, simId) {
  const { data, error } = await supabase
    .from('exams')
    .select('*')
    .eq('simulation_id', simId)
    .order('id', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function areAllExamsCompleted(supabase, simId) {
  const exams = await getExams(supabase, simId);
  return exams.length > 0 && exams.every((r) => r.status === 'completed');
}

function buildSubjectResults(exams) {
  return exams.map((exam) => {
    const subject = getSubject(exam.subject_key);
    const questions = exam.questions_json ? JSON.parse(exam.questions_json) : [];
    const answers = exam.answers_json ? JSON.parse(exam.answers_json) : [];
    const grading = exam.grading_json ? JSON.parse(exam.grading_json) : [];
    const details = grading.map((g) => {
      const q = questions[g.index] || {};
      const studentAnswer = answers[g.index];
      const answerText =
        q.type === 'open'
          ? String(studentAnswer ?? '')
          : studentAnswer === null || studentAnswer === undefined
            ? '—'
            : (q.options && q.options[studentAnswer]) || `Choix ${studentAnswer}`;
      return {
        topic: q.topic || subject?.name || 'Chapitre',
        correct: !!g.correct,
        question: q.question || '',
        type: q.type || 'mcq',
        answer: answerText,
        explanation: g.feedback || q.explanation || '',
      };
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

export async function computeResult(supabase, simId) {
  const sim = await getSimulation(supabase, simId);
  if (!sim) throw new Error('Simulation introuvable');

  if (sim.status === 'completed' && sim.result_json) {
    return JSON.parse(sim.result_json);
  }

  const exams = await getExams(supabase, simId);
  const subjectResults = buildSubjectResults(exams);
  const global = computeGlobal(subjectResults);
  const analysis = await buildAnalysis(subjectResults);

  // Corrections détaillées des exercices échoués (affichées aux offres payantes).
  const corrections = [];
  for (const r of subjectResults) {
    for (const d of r.details) {
      if (!d.correct) {
        corrections.push({
          subject: r.name,
          coeff: r.coeff,
          topic: d.topic,
          question: d.question,
          answer: d.answer,
          feedback: d.explanation,
        });
      }
    }
  }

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
    corrections,
  };

  const { error } = await supabase
    .from('simulations')
    .update({ status: 'completed', completed_at: new Date().toISOString(), result_json: JSON.stringify(result) })
    .eq('id', simId);
  if (error) throw error;

  return result;
}

export async function listSimulations(supabase) {
  const { data, error } = await supabase
    .from('simulations')
    .select('id, type, subject_key, status, created_at, completed_at, result_json, exams(status)')
    .order('id', { ascending: false })
    .limit(100);
  if (error) throw error;

  return (data || []).map((sim) => {
    const exams = sim.exams || [];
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
