import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { publicPlans, getPlan } from '../data/plans.js';
import {
  getSubscription,
  resolvePlan,
  getUsage,
  quotaInfo,
  activatePlan,
  fulfillPayment,
  resolveSaspaySession,
  syncPendingPayments,
  serviceClient,
} from '../services/billing.js';
import { saspayEnabled, createCheckout, verifyWebhook } from '../services/saspay.js';
import config from '../config.js';

const router = Router();

// Liste publique des offres.
router.get('/plans', (req, res) => {
  res.json({ plans: publicPlans(), payEnabled: saspayEnabled() });
});

// État d'abonnement de l'utilisateur connecté (+ quotas + paiements en attente).
router.get('/status', requireAuth, async (req, res, next) => {
  try {
    const subscription = await getSubscription(req.supabase, req.user.id);
    const { plan, active } = resolvePlan(subscription);
    const usage = await getUsage(req.supabase, plan);
    const quota = quotaInfo(plan, usage);
    const sync = await syncPendingPayments(req.supabase, req.user.id);

    res.json({
      plan: plan.id,
      tier: plan.tier,
      active,
      expires_at: subscription?.current_period_end || null,
      quota,
      payEnabled: saspayEnabled(),
      pending_resolved: sync.activated,
    });
  } catch (err) {
    next(err);
  }
});

// Crée une session de paiement SasPay pour un plan payant.
router.post('/checkout', requireAuth, async (req, res, next) => {
  try {
    const plan = getPlan(String(req.body?.plan || ''));
    if (!plan || plan.tier === 0) {
      return res.status(400).json({ error: 'Offre invalide.' });
    }
    if (!saspayEnabled()) {
      return res.status(503).json({ error: 'Paiement indisponible pour le moment.' });
    }

    // 1) Enregistre d'abord la tentative chez nous (corrélation fiable).
    const { data: payment, error: pErr } = await req.supabase
      .from('payments')
      .insert({
        user_id: req.user.id,
        plan: plan.id,
        amount: plan.price.toFixed(2),
        currency: plan.currency,
        status: 'pending',
      })
      .select('id')
      .single();
    if (pErr) throw pErr;

    // 2) Crée la session de checkout hébergée SasPay.
    const returnUrl = `${config.appUrl || 'http://localhost:4000'}/paiement.html?payment=${payment.id}`;
    const sas = await createCheckout({
      amount: plan.price.toFixed(2),
      currency: plan.currency,
      description: `Abonnement Simulateur BEPC — ${plan.name}`,
      customer_email: req.user.email,
      customer_name: req.user.full_name,
      country: 'CI',
      return_url: returnUrl,
      metadata: { user_id: req.user.id, plan: plan.id, payment_id: payment.id },
    });

    const session = sas?.data || {};
    await req.supabase
      .from('payments')
      .update({ saspay_session_id: session.id || null })
      .eq('id', payment.id);

    res.json({ payment_id: payment.id, checkout_url: session.checkout_url || null });
  } catch (err) {
    console.error('[billing/checkout]', err.message);
    res.status(500).json({ error: err.message || "Échec de la création du paiement." });
  }
});

// Vérifie le statut d'un paiement et active l'abonnement si réussi.
router.get('/session-status', requireAuth, async (req, res, next) => {
  try {
    const paymentId = String(req.query.payment || '');
    if (!paymentId) return res.status(400).json({ error: 'Paramètre manquant.' });

    const { data: payment, error } = await req.supabase
      .from('payments')
      .select('*')
      .eq('id', paymentId)
      .maybeSingle();
    if (error) throw error;
    if (!payment) return res.status(404).json({ error: 'Paiement introuvable.' });

    if (payment.status === 'success') {
      return res.json({ status: 'success', plan: payment.plan });
    }

    if (!payment.saspay_session_id) {
      return res.json({ status: 'pending' });
    }

    const resolved = await resolveSaspaySession(payment.saspay_session_id);
    if (resolved.paid) {
      await fulfillPayment(req.supabase, { ...payment, saspay_transaction_id: resolved.transaction_id });
      return res.json({ status: 'success', plan: payment.plan });
    }

    return res.json({ status: 'pending' });
  } catch (err) {
    next(err);
  }
});

// Webhook SasPay (sans jeton utilisateur) : active l'abonnement en temps réel.
// La signature est vérifiée puis l'activation est faite via le client service_role.
router.post('/webhook', async (req, res, next) => {
  const rawBody = req.bodyRaw || '';
  const signature = req.headers['x-webhook-signature'] || '';
  const timestamp = req.headers['x-webhook-timestamp'] || '';
  const event = req.headers['x-webhook-event'] || '';

  if (!verifyWebhook(rawBody, signature, timestamp)) {
    return res.status(403).json({ error: 'Signature invalide.' });
  }

  let payload = null;
  try {
    payload = rawBody ? JSON.parse(rawBody) : {};
  } catch {
    return res.status(400).json({ error: 'Corps invalide.' });
  }

  const svc = serviceClient();
  if (!svc) {
    console.warn('[billing/webhook] service_role absent — activation différée au retour client.');
    return res.json({ ok: true, deferred: true });
  }

  try {
    if (event === 'transaction.success' || payload.event === 'transaction.success') {
      const data = payload.data || {};
      const meta = data.metadata || {};
      const paymentId = meta.payment_id || data.external_reference || null;

      if (paymentId) {
        const { data: payment } = await svc
          .from('payments')
          .select('*')
          .eq('id', paymentId)
          .maybeSingle();
        if (payment && payment.status !== 'success') {
          await fulfillPayment(svc, { ...payment, saspay_transaction_id: data.id || null });
        }
      }
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
