import crypto from 'node:crypto';
import config from '../config.js';

// =====================================================================
//  Client SasPay — checkout hébergé + vérification + signature webhook.
//  La clé API est secrète : jamais exposée côté navigateur.
// =====================================================================

const BASE = config.saspay.baseUrl.replace(/\/$/, '');

async function saspay(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        Authorization: `Bearer ${config.saspay.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new Error('Impossible de joindre SasPay.');
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* réponse sans JSON */
  }

  if (!res.ok) {
    const message =
      data?.error?.message || data?.message || `SasPay a répondu HTTP ${res.status}.`;
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }
  return data;
}

export function saspayEnabled() {
  return Boolean(config.saspay.apiKey);
}

// Crée une session de checkout hébergée. Retourne `data` (dont `checkout_url`).
export function createCheckout({ amount, currency, description, customer_email, customer_name, country, return_url, metadata }) {
  return saspay('/checkout-sessions/', {
    method: 'POST',
    body: { amount, currency, description, customer_email, customer_name, country, return_url, metadata },
  });
}

// Statut d'une session (re-vérifié côté gateway).
export function getCheckoutStatus(sessionId) {
  return saspay(`/checkout-sessions/${sessionId}/status/`);
}

// Détail d'une session.
export function getCheckout(sessionId) {
  return saspay(`/checkout-sessions/${sessionId}/`);
}

// Vérifie le statut réel d'un paiement.
export function verifyPayment(paymentId) {
  return saspay(`/payments/${paymentId}/verify/`);
}

// Vérifie la signature d'un webhook : HMAC-SHA256 de `timestamp.body`,
// tolérance de 5 minutes, comparaison en temps constant.
export function verifyWebhook(rawBody, signatureHeader, timestampHeader) {
  const secret = config.saspay.webhookSecret;
  if (!secret || !signatureHeader || !timestampHeader) return false;

  const now = Math.floor(Date.now() / 1000);
  const ts = Number(timestampHeader);
  if (!Number.isFinite(ts) || Math.abs(now - ts) > 300) return false;

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${timestampHeader}.${rawBody}`)
    .digest('hex');

  const a = Buffer.from(String(signatureHeader));
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
