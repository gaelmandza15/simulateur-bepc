import { PLANS, getPlan, addMonths } from '../data/plans.js';
import { createClient } from '@supabase/supabase-js';
import config from '../config.js';
import { getCheckoutStatus } from './saspay.js';

// =====================================================================
//  Logique d'abonnement : résolution du plan, quotas, activation.
//  - Un utilisateur sans ligne `subscriptions` est en offre Découverte (gratuite).
//  - Les quotas comptent les simulations *terminées* sur une fenêtre glissante.
// =====================================================================

const DAY_MS = 24 * 60 * 60 * 1000;

// Client service_role (pour le webhook, sans jeton utilisateur). Null si absent.
export function serviceClient() {
  if (!config.supabaseServiceRoleKey) return null;
  return createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function getSubscription(supabase, userId) {
  const { data, error } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data || null;
}

// Résout le plan effectif d'un utilisateur (abonnement actif ou Découverte).
export function resolvePlan(subscription) {
  if (!subscription) {
    return { plan: PLANS.decouverte, subscription: null, active: false };
  }
  const plan = getPlan(subscription.plan) || PLANS.decouverte;
  const active =
    subscription.status === 'active' &&
    (!subscription.current_period_end || new Date(subscription.current_period_end) > new Date());
  return { plan: active ? plan : PLANS.decouverte, subscription, active };
}

// Comptage de l'usage :
// - quota mensuel/hebdo : simulations *terminées* sur la fenêtre glissante ;
// - garde-fou anti-spam : nombre de simulations *en cours* (non terminées).
// Une simulation abandonnée ne consomme donc pas de quota, mais on limite le
// nombre de sessions ouvertes en parallèle.
export async function getUsage(supabase, plan) {
  const now = new Date();
  const fullWindow = new Date(now.getTime() - 30 * DAY_MS).toISOString();
  const subjWindow = new Date(now.getTime() - (plan.subjectWindowDays ?? 30) * DAY_MS).toISOString();

  const [fullDone, subjDone, fullActive, subjActive] = await Promise.all([
    supabase.from('simulations').select('id', { count: 'exact', head: true })
      .eq('type', 'full').eq('status', 'completed').gte('completed_at', fullWindow),
    supabase.from('simulations').select('id', { count: 'exact', head: true })
      .eq('type', 'subject').eq('status', 'completed').gte('completed_at', subjWindow),
    supabase.from('simulations').select('id', { count: 'exact', head: true })
      .eq('type', 'full').eq('status', 'in_progress'),
    supabase.from('simulations').select('id', { count: 'exact', head: true })
      .eq('type', 'subject').eq('status', 'in_progress'),
  ]);

  return {
    fullCompleted: fullDone.count ?? 0,
    subjectCompleted: subjDone.count ?? 0,
    fullInProgress: fullActive.count ?? 0,
    subjectInProgress: subjActive.count ?? 0,
  };
}

const FULL_IN_PROGRESS_CAP = 1;
const SUBJECT_IN_PROGRESS_CAP = 3;

export function quotaInfo(plan, usage) {
  const fullLimit = plan.fullPerMonth ?? Infinity;
  const subjLimit = plan.subjectPerMonth ?? Infinity;
  return {
    plan: plan.id,
    tier: plan.tier,
    full: {
      used: usage.fullCompleted,
      limit: Number.isFinite(fullLimit) ? fullLimit : null,
      remaining: Number.isFinite(fullLimit) ? Math.max(0, fullLimit - usage.fullCompleted) : Infinity,
      inProgress: usage.fullInProgress,
      inProgressCap: FULL_IN_PROGRESS_CAP,
    },
    subject: {
      used: usage.subjectCompleted,
      limit: Number.isFinite(subjLimit) ? subjLimit : null,
      remaining: Number.isFinite(subjLimit) ? Math.max(0, subjLimit - usage.subjectCompleted) : Infinity,
      inProgress: usage.subjectInProgress,
      inProgressCap: SUBJECT_IN_PROGRESS_CAP,
    },
  };
}

export function canStart(quota, type) {
  if (type === 'subject') {
    if (quota.subject.remaining <= 0) {
      return { ok: false, code: 'quota', message: 'Tu as atteint la limite de ton offre. Passe à une formule supérieure pour continuer.' };
    }
    if (quota.subject.inProgress >= quota.subject.inProgressCap) {
      return { ok: false, code: 'in_progress', message: 'Tu as déjà des épreuves isolées en cours. Termine-les avant d\'en commencer de nouvelles.' };
    }
    return { ok: true };
  }
  if (quota.full.remaining <= 0) {
    return { ok: false, code: 'quota', message: 'Tu as atteint la limite de ton offre. Passe à une formule supérieure pour continuer.' };
  }
  if (quota.full.inProgress >= quota.full.inProgressCap) {
    return { ok: false, code: 'in_progress', message: 'Tu as déjà une simulation BEPC complète en cours. Termine-la ou reprends-la avant d\'en lancer une autre.' };
  }
  return { ok: true };
}

// Active (ou prolonge) un abonnement pour un utilisateur.
export async function activatePlan(supabase, userId, planId) {
  const plan = getPlan(planId);
  if (!plan || plan.tier === 0) return null;

  const now = new Date();
  const existing = await getSubscription(supabase, userId);

  let periodStart = now;
  if (
    existing &&
    existing.status === 'active' &&
    existing.plan === planId &&
    existing.current_period_end &&
    new Date(existing.current_period_end) > now
  ) {
    periodStart = new Date(existing.current_period_end);
  }
  const periodEnd = addMonths(periodStart, plan.months);

  const { error } = await supabase.from('subscriptions').upsert(
    {
      user_id: userId,
      plan: planId,
      status: 'active',
      current_period_start: periodStart.toISOString(),
      current_period_end: periodEnd.toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  );
  if (error) throw error;
  return { planId, current_period_end: periodEnd.toISOString() };
}

// Marque un paiement comme réussi et active le plan associé. Idempotent.
export async function fulfillPayment(supabase, payment) {
  if (payment.status === 'success') return payment;

  const { error: upErr } = await supabase
    .from('payments')
    .update({ status: 'success', paid_at: new Date().toISOString(), saspay_transaction_id: payment.saspay_transaction_id || null })
    .eq('id', payment.id);
  if (upErr) throw upErr;

  await activatePlan(supabase, payment.user_id, payment.plan);

  const { data } = await supabase.from('payments').select('*').eq('id', payment.id).maybeSingle();
  return data || { ...payment, status: 'success' };
}

// Vérifie côté SasPay si une session a été payée. Retourne
// { paid, transaction_id } ou { paid: false }.
export async function resolveSaspaySession(sessionId) {
  const data = await getCheckoutStatus(sessionId);
  const d = data?.data || {};
  const status = String(d.status || '').toUpperCase();
  if (status === 'PAID') {
    const txn = d.transaction && (typeof d.transaction === 'object' ? d.transaction : null);
    return { paid: true, transaction_id: txn?.id || null };
  }
  return { paid: false, transaction_id: null };
}

// Tente de résoudre les paiements en attente d'un utilisateur (retour depuis
// SasPay perdu, onglet fermé, etc.). Retourne le statut de synchro.
export async function syncPendingPayments(supabase, userId) {
  // On ne revérifie que les paiements récents (24 h) pour garder /status rapide.
  const since = new Date(Date.now() - DAY_MS).toISOString();
  const { data: pending, error } = await supabase
    .from('payments')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'pending')
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(3);
  if (error) throw error;

  let activated = 0;
  for (const p of pending || []) {
    if (!p.saspay_session_id) continue;
    try {
      const res = await resolveSaspaySession(p.saspay_session_id);
      if (res.paid) {
        await fulfillPayment(supabase, { ...p, saspay_transaction_id: res.transaction_id });
        activated++;
      }
    } catch {
      /* session absente ou indisponible : on laisse en pending */
    }
  }
  return { checked: (pending || []).length, activated };
}

// Applique les restrictions du plan au résultat (stocké complet en base).
export function gateResult(result, plan) {
  const tier = plan?.tier ?? 0;
  const g = { ...result };

  if (tier >= 2) return g; // Réussite / Pass : tout est débloqué.

  if (tier === 1) {
    // Essentiel : pas de courbe d'évolution ni de plan "personnalisé" complet.
    g.locked = { curve: true };
    return g;
  }

  // Découverte : note + relevé visibles, mais verdict, plan et corrections verrouillés.
  const analysis = result.analysis || {};
  g.analysis = {
    ...analysis,
    weaknesses: (analysis.weaknesses || []).slice(0, 1),
    plan: [],
  };
  g.corrections = [];
  g.locked = { verdict: true, corrections: true, plan: true, curve: true };
  return g;
}
