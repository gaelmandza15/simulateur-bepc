import { getSubject } from '../data/program.js';
import { aiAvailable, chatJSON } from './ai.js';

// =====================================================================
//  Correction d'une épreuve :
//  - QCM corrigés de façon déterministe (fiable et instantané)
//  - Questions ouvertes corrigées par l'IA (ou heuristique sans IA)
// =====================================================================

function scoreOpenByKeywords(answer, keyPoints, modelAnswer) {
  if (!answer || !String(answer).trim()) return 0;
  const haystack = `${String(answer).toLowerCase()} ${String(modelAnswer).toLowerCase()}`;
  const kps = Array.isArray(keyPoints) && keyPoints.length ? keyPoints : [modelAnswer];
  const hits = kps.filter((kp) => {
    const tokens = String(kp)
      .toLowerCase()
      .split(/[^a-zà-ÿ0-9]+/)
      .filter((t) => t.length >= 4);
    return tokens.length > 0 && tokens.every((t) => haystack.includes(t));
  }).length;

  const ratio = kps.length ? hits / kps.length : haystack.includes('_') ? 0 : 0.5;
  if (ratio >= 0.66) return 1;
  if (ratio > 0) return 0.5;
  return 0;
}

const GRADE_SYSTEM = `Tu es un correcteur expérimenté du BEPC (Côte d'Ivoire). Corrige des réponses d'élèves à des questions ouvertes.

Pour chaque réponse, attribue une note partielle entre 0 et le maximum indiqué, en points entiers ou demi-points (0,5). Sois juste mais exigeant, comme au BEPC.

Réponds UNIQUEMENT avec un objet JSON valide de la forme :
{
  "grades": [
    { "index": 0, "earned": 1, "feedback": "Explication pédagogique de la note" }
  ]
}
"index" reprend l'index de la question fournie.`;

async function gradeOpenWithAI(subject, openItems) {
  const user = `Matière : ${subject.name}\n\nQuestions et réponses de l'élève :\n${openItems
    .map(
      (it, i) =>
        `[${i}] Question (index=${it.index}, max=${it.points}) : ${it.q.question}\n` +
        `Corrigé attendu : ${it.q.modelAnswer}\n` +
        `Points clés : ${(it.q.keyPoints || []).join(' ; ')}\n` +
        `Réponse élève : ${it.ans || '(vide)'}\n`,
    )
    .join('\n')}\nAttribue une note pour chaque index.`;

  const data = await chatJSON(GRADE_SYSTEM, user);
  const grades = Array.isArray(data?.grades) ? data.grades : [];
  return grades;
}

export async function gradeExam(subjectKey, questions, answers) {
  const subject = getSubject(subjectKey);
  const grading = [];
  const openItems = [];

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const ans = answers[i];
    const points = q.points ?? 1;

    if (q.type !== 'open') {
      const correct = Number(ans) === Number(q.correctIndex);
      grading.push({
        index: i,
        earned: correct ? points : 0,
        points,
        correct,
        feedback: correct ? '' : q.explanation || '',
      });
    } else {
      openItems.push({ index: i, q, ans, points });
    }
  }

  if (openItems.length > 0) {
    let aiGrades = null;
    if (aiAvailable()) {
      try {
        aiGrades = await gradeOpenWithAI(subject, openItems);
      } catch (err) {
        console.warn(`[grading] IA indisponible pour la correction ouverte (${err.message}) — heuristique.`);
      }
    }

    for (const it of openItems) {
      const ai = aiGrades?.find((g) => Number(g.index) === it.index);
      let earned = scoreOpenByKeywords(it.ans, it.q.keyPoints, it.q.modelAnswer);
      let feedback = it.q.explanation || '';

      if (ai && Number.isFinite(Number(ai.earned))) {
        earned = Math.max(0, Math.min(it.points, Number(ai.earned)));
        if (ai.feedback) feedback = ai.feedback;
      } else {
        earned = Math.min(it.points, earned * it.points);
        if (!feedback) feedback = `Réponse attendue : ${it.q.modelAnswer}`;
      }

      grading.push({ index: it.index, earned, points: it.points, correct: earned >= it.points, feedback });
    }
  }

  grading.sort((a, b) => a.index - b.index);
  return grading;
}

export function computeScore20(questions, grading) {
  const total = questions.reduce((s, q) => s + (q.points ?? 1), 0);
  const earned = grading.reduce((s, g) => s + (g.earned ?? 0), 0);
  if (total <= 0) return 0;
  return Math.round((earned / total) * 20 * 100) / 100;
}
