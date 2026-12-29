import config from '../config.js';
import { aiAvailable, chatJSON } from './ai.js';

// =====================================================================
//  Diagnostic de performance : points forts, points faibles, plan de révision.
//  IA si disponible, sinon analyse déterministe basée sur les résultats.
// =====================================================================

// Calcule la moyenne pondérée, le verdict et la mention.
export function computeGlobal(subjectResults, passMark = config.passMark) {
  let totalWeighted = 0;
  let totalCoeff = 0;
  for (const r of subjectResults) {
    totalWeighted += r.score20 * r.coeff;
    totalCoeff += r.coeff;
  }
  const avg = totalCoeff > 0 ? totalWeighted / totalCoeff : 0;
  const maxPoints = totalCoeff * 20;
  const passThreshold = totalCoeff * passMark;

  let mention = null;
  if (avg >= passMark) {
    if (avg >= 16) mention = 'Très Bien';
    else if (avg >= 14) mention = 'Bien';
    else if (avg >= 12) mention = 'Assez Bien';
    else mention = 'Passable';
  }

  return {
    avg: Math.round(avg * 100) / 100,
    totalWeighted: Math.round(totalWeighted * 100) / 100,
    totalCoeff,
    maxPoints,
    passThreshold,
    passMark,
    verdict: avg >= passMark ? 'admitted' : 'failed',
    mention,
    margin: Math.round((totalWeighted - passThreshold) * 100) / 100,
  };
}

// Analyse déterministe (repli sans IA) : chapitres réussis/échoués par matière.
function deterministicAnalysis(subjectResults) {
  const strengths = [];
  const weaknesses = [];
  const plan = [];

  for (const r of subjectResults) {
    const passed = r.details.filter((d) => d.correct).map((d) => d.topic);
    const failed = r.details.filter((d) => !d.correct);

    if (r.score20 >= 13) {
      const topics = [...new Set(passed)].slice(0, 4).join(', ');
      strengths.push({
        title: `${r.name} (${r.score20.toFixed(1)}/20)`,
        desc: topics
          ? `Solide maîtrise sur : ${topics}. Cette matière consolide ton total avec ${(r.score20 * r.coeff).toFixed(1)} points.`
          : `Très bon niveau général. Cette matière rapporte ${(r.score20 * r.coeff).toFixed(1)} points à ton total.`,
      });
    } else if (r.score20 < config.passMark) {
      const topics = [...new Set(failed.map((f) => f.topic))].slice(0, 4).join(', ');
      weaknesses.push({
        title: `${r.name} (${r.score20.toFixed(1)}/20 — Coeff. ${r.coeff})`,
        desc: topics
          ? `Des lacunes détectées sur : ${topics}. Tu perds ici ${((config.passMark - r.score20) * r.coeff).toFixed(1)} points par rapport à la moyenne requise.`
          : `Niveau insuffisant dans cette matière. Tu perds ${((config.passMark - r.score20) * r.coeff).toFixed(1)} points par rapport à la moyenne.`,
      });
    }

    for (const f of failed) {
      plan.push({
        subject: r.name,
        coeff: r.coeff,
        topic: f.topic,
        why: r.whyImportant,
        remediation: f.explanation || 'Revois ce chapitre dans ton manuel et refais des exercices ciblés.',
      });
    }
  }

  plan.sort((a, b) => b.coeff * (20 - (b.score ?? 0)) - a.coeff * (20 - (a.score ?? 0)));
  const summary =
    strengths.length && !weaknesses.length
      ? 'Bon équilibre général : tes acquis sont solides, concentre-toi sur le perfectionnement pour viser une mention supérieure.'
      : weaknesses.length
        ? `Diagnostic : ${weaknesses.length} matière(s) sous la moyenne, ${strengths.length} matière(s) solide(s). Priorise les révisions ci-dessous.`
        : 'Niveau homogène à consolider : quelques révisions ciblées suffiront à basculer au-dessus de la moyenne.';

  return { summary, strengths, weaknesses, plan: plan.slice(0, 4) };
}

const ANALYSIS_SYSTEM = `Tu es un conseiller pédagogique expert du BEPC (Côte d'Ivoire). Analyse les résultats détaillés d'un élève et produis un diagnostic personnalisé, motivant et précis.

Réponds UNIQUEMENT avec un objet JSON valide de la forme :
{
  "summary": "Résumé global en 1-2 phrases",
  "strengths": [ { "title": "Matière (note/20)", "desc": "Ce que l'élève maîtrise et pourquoi c'est un atout" } ],
  "weaknesses": [ { "title": "Matière (note/20 — Coeff. X)", "desc": "Ce qui bloque, les chapitres concernés et l'impact sur la moyenne" } ],
  "plan": [ { "subject": "Matière", "coeff": 2, "topic": "Chapitre à travailler", "why": "Raison de le prioriser", "remediation": "Conseil de révision concret" } ]
}
Règles :
- "strengths" : matières à 13/20 ou plus.
- "weaknesses" : matières sous la moyenne (10/20).
- "plan" : 3 à 4 actions priorisées par impact (coefficient × écart à la moyenne), basées sur les chapitres réellement échoués.
- Rédige en français, de façon encourageante et concrète.`;

async function aiAnalysis(subjectResults) {
  const user = `Résultats par matière :\n${subjectResults
    .map(
      (r) =>
        `- ${r.name} (coeff ${r.coeff}) : ${r.score20.toFixed(2)}/20\n` +
        `  Chapitres réussis : ${r.details.filter((d) => d.correct).map((d) => d.topic).join(' ; ') || '—'}\n` +
        `  Chapitres échoués : ${r.details.filter((d) => !d.correct).map((d) => d.topic).join(' ; ') || '—'}`,
    )
    .join('\n')}\n\nProduis le diagnostic JSON demandé.`;

  const data = await chatJSON(ANALYSIS_SYSTEM, user);
  return {
    summary: String(data?.summary || ''),
    strengths: Array.isArray(data?.strengths) ? data.strengths : [],
    weaknesses: Array.isArray(data?.weaknesses) ? data.weaknesses : [],
    plan: Array.isArray(data?.plan) ? data.plan : [],
  };
}

export async function buildAnalysis(subjectResults) {
  const deterministic = deterministicAnalysis(subjectResults);

  if (aiAvailable()) {
    try {
      const ai = await aiAnalysis(subjectResults);
      return {
        summary: ai.summary || deterministic.summary,
        strengths: ai.strengths.length ? ai.strengths : deterministic.strengths,
        weaknesses: ai.weaknesses.length ? ai.weaknesses : deterministic.weaknesses,
        plan: ai.plan.length ? ai.plan : deterministic.plan,
      };
    } catch (err) {
      console.warn(`[analysis] IA indisponible (${err.message}) — diagnostic déterministe.`);
    }
  }
  return deterministic;
}
