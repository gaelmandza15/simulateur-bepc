import config from '../config.js';
import { getSubject } from '../data/program.js';
import { aiAvailable, chatJSON } from './ai.js';

// --- Utilitaires de mélange ---
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildMcq(optionsTexts, correctIdx) {
  const withFlags = optionsTexts.map((text, i) => ({ text, correct: i === correctIdx }));
  const shuffled = shuffle(withFlags);
  return {
    options: shuffled.map((o) => o.text),
    correctIndex: shuffled.findIndex((o) => o.correct),
  };
}

// --- Génération à partir de la banque intégrée (mode démo / sans IA) ---
function generateFromBank(subject, count) {
  const selected = shuffle(subject.bank).slice(0, count);
  return selected.map((item, idx) => {
    const mcq = buildMcq(item.options, item.correct);
    return {
      id: idx,
      type: 'mcq',
      topic: item.topic,
      context: item.context || '',
      question: item.q,
      options: mcq.options,
      correctIndex: mcq.correctIndex,
      points: 1,
      explanation: item.remediation,
    };
  });
}

// --- Génération par IA ---
function normalizePoints(q, type) {
  const n = Number(q?.points);
  if (Number.isFinite(n) && n > 0) return Math.max(1, Math.min(5, Math.round(n)));
  return type === 'open' ? 2 : 1; // les réponses rédigées pèsent plus lourd, comme au vrai BEPC
}

function normalizeQuestions(raw, count) {
  const list = Array.isArray(raw?.questions) ? raw.questions : raw;
  if (!Array.isArray(list)) throw new Error('Format de questions IA invalide.');

  return list.slice(0, count).map((q, idx) => {
    const type = q?.type === 'open' ? 'open' : 'mcq';
    const options = Array.isArray(q?.options) ? q.options.map(String) : [];
    const base = {
      id: idx,
      type,
      topic: String(q?.topic || 'Programme 3ème'),
      context: String(q?.context || ''),
      question: String(q?.question || q?.q || 'Question'),
      points: normalizePoints(q, type),
      explanation: String(q?.explanation || ''),
    };

    if (type === 'mcq') {
      let opts = options.length >= 2 ? options.slice(0, 6) : ['Vrai', 'Faux'];
      let correct = Number(q?.correctIndex ?? q?.correct ?? 0);
      if (!Number.isInteger(correct) || correct < 0 || correct >= opts.length) correct = 0;
      return { ...base, options: opts, correctIndex: correct };
    }

    return {
      ...base,
      modelAnswer: String(q?.modelAnswer || ''),
      keyPoints: Array.isArray(q?.keyPoints) ? q.keyPoints.map(String) : [],
    };
  });
}

const GEN_SYSTEM = `Tu es un enseignant certifié du programme officiel de 3ème en Côte d'Ivoire, expert dans la conception d'épreuves du BEPC (Brevet d'Études du Premier Cycle).

Tu conçois une épreuve d'examen réaliste, comme celle du jour du BEPC : elle doit contenir à la fois des QCM ET des questions à réponse rédigée (l'élève doit écrire sa réponse, raisonner, justifier).

Réponds UNIQUEMENT avec un objet JSON valide (aucun texte avant ou après) respectant exactement cette structure :
{
  "questions": [
    {
      "type": "mcq",
      "topic": "Chapitre / thème du programme",
      "context": "Énoncé ou situation (chaîne vide \"\" si inutile)",
      "question": "La question posée",
      "options": ["Réponse A", "Réponse B", "Réponse C", "Réponse D"],
      "correctIndex": 0,
      "points": 1,
      "explanation": "Correction détaillée et pédagogique"
    },
    {
      "type": "open",
      "topic": "Chapitre / thème du programme",
      "context": "Énoncé ou situation (chaîne vide \"\" si inutile)",
      "question": "La question ouverte (à réponse rédigée : démonstration, justification, calcul détaillé ou paragraphe argumenté)",
      "modelAnswer": "Le corrigé type complet et rédigé",
      "keyPoints": ["point clé 1", "point clé 2", "point clé 3"],
      "points": 2,
      "explanation": "Correction détaillée"
    }
  ]
}

Règles strictes :
- Chaque question doit porter sur UNE des leçons officielles du programme fournies dans la liste (le champ "topic" doit reprendre exactement le libellé de cette leçon). Ne sors JAMAIS du programme officiel ivoirien.
- Génère exactement le nombre de questions demandé, en couvrant des leçons DIFFÉRENTES du programme.
- Répartition : environ la MOITIÉ des questions doivent être de type "open" (réponse rédigée), le reste en "mcq" (4 options). C'est une vraie épreuve, pas un simple quiz.
- "correctIndex" est l'index (0 à 3) de l'unique bonne réponse dans "options".
- "points" : 1 pour un QCM, 2 ou 3 pour une question ouverte (les réponses rédigées valent plus de points).
- Pour les questions "open", fournis toujours "modelAnswer" (corrigé rédigé) et "keyPoints" (3 à 5 éléments attendus).
- Rédige en français, SAUF pour l'Anglais : rédige énoncés et questions en anglais.
- Chaque question doit être inédite, claire et différente des autres.`;

const SUBJECT_GUIDANCE = {
  maths:
    "Exercices avec calcul détaillé et justification rédigée (résolution d'équations, théorème, démonstration).",
  francais:
    "Étude de texte avec questions rédigées + une petite rédaction/argumentation personnelle.",
  pc: 'Exercices de calcul avec raisonnement rédigé (lois, équations-bilans, conversions).',
  svt: 'Questions de cours à réponse rédigée (explications, schémas à décrire, raisonnement scientifique).',
  hg: 'Questions de connaissances + un paragraphe argumenté (histoire et géographie de la CI).',
  anglais:
    'Questions de grammaire en QCM + une ou deux phrases/réponses courtes à rédiger en anglais.',
  edhc: 'Questions de réflexion citoyenne à réponse rédigée (institutions, droits, civisme).',
};

async function generateWithAI(subject, count) {
  const lang = subject.key === 'anglais' ? 'anglais' : 'français';
  const guidance = SUBJECT_GUIDANCE[subject.key] || '';
  const user =
    `Matière : ${subject.name}\nLangue de rédaction : ${lang}\n` +
    `Leçons officielles du programme ivoirien de 3ème (à utiliser exclusivement) :\n${subject.program
      .map((l, i) => `${i + 1}. ${l}`)
      .join('\n')}\n\n` +
    `Consigne pédagogique : ${guidance}\nNombre de questions : ${count}\n\n` +
    `Génère l'épreuve complète au format JSON demandé (environ la moitié de questions à réponse rédigée, toutes basées sur les leçons officielles ci-dessus).`;

  const data = await chatJSON(GEN_SYSTEM, user);
  const questions = normalizeQuestions(data, count);

  if (questions.length === 0) throw new Error("L'IA n'a généré aucune question.");
  return questions;
}

// Point d'entrée : génère un sujet pour une matière.
export async function generateQuestions(subjectKey, count = config.questionsPerSubject) {
  const subject = getSubject(subjectKey);
  if (!subject) throw new Error(`Matière inconnue : ${subjectKey}`);

  if (aiAvailable()) {
    try {
      return { questions: await generateWithAI(subject, count), source: 'ai' };
    } catch (err) {
      console.warn(`[generator] IA indisponible pour ${subjectKey} (${err.message}) — repli sur la banque.`);
      return { questions: generateFromBank(subject, count), source: 'bank' };
    }
  }
  return { questions: generateFromBank(subject, count), source: 'bank' };
}

// Version "sûre" envoyée au client (sans corrigés).
export function sanitizeQuestions(questions) {
  return questions.map((q) => {
    const safe = {
      id: q.id,
      type: q.type,
      topic: q.topic,
      context: q.context,
      question: q.question,
      points: q.points ?? 1,
      options: q.type === 'mcq' ? q.options : undefined,
    };
    if (q.type === 'open') {
      safe.keyPoints = q.keyPoints || [];
    }
    return safe;
  });
}
