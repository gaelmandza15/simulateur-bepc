import config from '../config.js';

// =====================================================================
//  Client IA multi-provider : OpenAI (et compatibles), Anthropic, Gemini.
//  Sans clé API, `aiAvailable()` renvoie false et l'app retombe sur la
//  banque de questions intégrée.
// =====================================================================

const DEFAULT_MODELS = {
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-5-haiku-latest',
  gemini: 'gemini-1.5-flash',
};

export function aiAvailable() {
  return Boolean(config.ai.apiKey);
}

function modelName() {
  return config.ai.model || DEFAULT_MODELS[config.ai.provider] || DEFAULT_MODELS.openai;
}

async function fetchWithTimeout(url, options, timeoutMs = config.ai.timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenAI(system, user, { json } = {}) {
  const base = config.ai.baseUrl || 'https://api.openai.com/v1';
  const messages = [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
  // NB : pas de response_format forcé ici afin de rester compatible avec
  // tous les endpoints OpenAI-compatibles (DeepSeek, OpenRouter, etc.).
  const body = { model: modelName(), messages, temperature: 0.6, max_tokens: 3000 };

  const res = await fetchWithTimeout(`${base.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.ai.apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`OpenAI API ${res.status}: ${text.slice(0, 400)}`);
  }
  const data = await res.json();
  return data?.choices?.[0]?.message?.content || '';
}

async function callAnthropic(system, user) {
  const base = config.ai.baseUrl || 'https://api.anthropic.com/v1';
  const res = await fetchWithTimeout(`${base.replace(/\/$/, '')}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': config.ai.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: modelName(),
      max_tokens: 2500,
      system,
      messages: [{ role: 'user', content: user }],
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Anthropic API ${res.status}: ${text.slice(0, 400)}`);
  }
  const data = await res.json();
  return data?.content?.map((c) => c.text || '').join('') || '';
}

async function callGemini(system, user, { json } = {}) {
  const base = config.ai.baseUrl || 'https://generativelanguage.googleapis.com/v1beta';
  const model = modelName();
  const url = `${base.replace(/\/$/, '')}/models/${model}:generateContent?key=${encodeURIComponent(
    config.ai.apiKey,
  )}`;
  const res = await fetchWithTimeout(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: `${system}\n\n${user}` }] }],
      generationConfig: { temperature: 0.6, maxOutputTokens: 2500, responseMimeType: json ? 'application/json' : 'text/plain' },
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Gemini API ${res.status}: ${text.slice(0, 400)}`);
  }
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
}

// Appelle le LLM et renvoie le texte brut.
export async function chat(system, user, { json = false } = {}) {
  switch (config.ai.provider) {
    case 'anthropic':
      return callAnthropic(system, user);
    case 'gemini':
      return callGemini(system, user, { json });
    case 'openai':
    default:
      return callOpenAI(system, user, { json });
  }
}

// Extrait un objet JSON d'une réponse texte (gère les blocs markdown).
function extractJSON(text) {
  let t = (text || '').trim();
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) t = fence[1].trim();
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Réponse IA non parsable (aucun JSON trouvé).');
  }
  return JSON.parse(t.slice(start, end + 1));
}

// Appelle le LLM et renvoie un objet JSON.
export async function chatJSON(system, user) {
  const text = await chat(system, user, { json: true });
  return extractJSON(text);
}
