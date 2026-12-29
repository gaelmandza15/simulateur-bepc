// Vue des offres / abonnement : affiche les formules, gère le checkout SasPay.
window.Billing = (() => {
  let plans = [];
  const PRICE_FMT = new Intl.NumberFormat('fr-FR');

  const INTERVAL_LABEL = { month: 'mois', quarter: '3 mois' };

  async function fetchPlans() {
    try {
      const data = await API.get('/billing/plans');
      plans = data.plans || [];
    } catch {
      plans = [];
    }
  }

  function renderStatus() {
    const el = document.getElementById('billing-status');
    const b = App.state.billing;
    if (!el) return;
    if (!b) {
      el.innerHTML = '<div class="empty-state">Chargement…</div>';
      return;
    }
    const names = {
      decouverte: 'Découverte',
      essentiel: 'Essentiel',
      reussite: 'Réussite',
      pass_trimestre: 'Pass Trimestre',
    };
    const exp = b.expires_at ? ` — valable jusqu'au ${new Date(b.expires_at).toLocaleDateString('fr-FR')}` : '';
    const q = b.quota;
    const fullTxt = q.full.limit === null ? 'illimitées' : `${q.full.remaining} / ${q.full.limit}`;
    const subjTxt = q.subject.limit === null ? 'illimitées' : `${q.subject.remaining} / ${q.subject.limit}`;

    let promo = '';
    if (b.plan !== 'pass_trimestre') {
      promo = `
        <div class="promo-banner">
          <span class="promo-emoji">🎯</span>
          <div>
            <strong>Objectif BEPC : le Pass Trimestre à 5 000 FCFA</strong>
            <span>3 mois d'accès illimité au lieu de 6 000 FCFA — tu économises 1 000 FCFA (soit 1 667 FCFA/mois).</span>
          </div>
        </div>`;
    }

    el.innerHTML = `
      <div class="billing-current">
        <span class="bc-plan">Formule actuelle : <strong>${names[b.plan] || b.plan}</strong></span>
        <span class="bc-exp">${exp}</span>
        <span class="bc-quota">Simulations complètes restantes : ${fullTxt} · Épreuves isolées restantes : ${subjTxt}</span>
      </div>
      ${promo}`;
  }

  function renderPlans() {
    const list = document.getElementById('plans-list');
    if (!list) return;
    list.innerHTML = '';
    const b = App.state.billing;

    plans.forEach((p) => {
      const isCurrent = b && b.plan === p.id;
      const featured = !!p.featured;
      const showCompare = p.compareAtPrice && p.compareAtPrice > p.price;

      let priceHtml;
      if (p.price === 0) {
        priceHtml = '<strong>Gratuit</strong>';
      } else {
        priceHtml = `
          <div class="price-row">
            ${showCompare ? `<span class="plan-compare">${PRICE_FMT.format(p.compareAtPrice)} FCFA</span>` : ''}
            <strong>${PRICE_FMT.format(p.price)} FCFA</strong>
            <span class="plan-interval">/ ${INTERVAL_LABEL[p.interval] || 'mois'}</span>
          </div>
          ${p.perMonth ? `<div class="plan-permonth">soit ${PRICE_FMT.format(p.perMonth)} FCFA / mois</div>` : ''}
          ${p.saving ? `<div class="plan-saving">Tu économises ${PRICE_FMT.format(p.saving)} FCFA</div>` : ''}`;
      }

      const card = document.createElement('div');
      card.className = `plan-card${featured ? ' featured' : ''}${isCurrent ? ' current' : ''}`;
      card.innerHTML = `
        ${featured ? `<div class="plan-ribbon">★ ${p.badge || 'Recommandé'}</div>` : ''}
        <div class="plan-head">
          <h3>${p.name}</h3>
          ${isCurrent ? '<span class="plan-tag">Actuel</span>' : ''}
        </div>
        <p class="plan-tagline">${p.tagline}</p>
        <div class="plan-price">${priceHtml}</div>
        <ul class="plan-features">
          ${p.features.map((f) => `<li>${f}</li>`).join('')}
        </ul>
        <div class="plan-cta"></div>`;

      const cta = card.querySelector('.plan-cta');
      if (isCurrent && p.tier > 0) {
        cta.innerHTML = '<span class="btn btn-ghost btn-block">Abonnement actif</span>';
      } else if (p.price === 0) {
        cta.innerHTML = '<span class="btn btn-outline btn-block">Offre de base</span>';
      } else {
        const btn = document.createElement('button');
        btn.className = `btn btn-block ${featured ? 'btn-primary' : 'btn-outline'}`;
        btn.textContent = isCurrent ? 'Prolonger' : (p.cta || 'Choisir cette formule');
        btn.addEventListener('click', () => checkout(p.id, btn));
        cta.appendChild(btn);
        cta.insertAdjacentHTML(
          'beforeend',
          `<div class="plan-note">${featured ? 'Paiement unique · 3 mois d\'accès · sans renouvellement automatique' : 'Paiement sécurisé · sans engagement'}</div>`,
        );
      }
      list.appendChild(card);
    });

    list.insertAdjacentHTML(
      'afterend',
      `<div class="pay-trust" id="pay-trust">
        <span class="pay-lock">🔒</span>
        <span>Paiement sécurisé par <strong>SasPay</strong></span>
        <span class="pay-methods">Orange Money · MTN MoMo · Moov Money · Wave · Djamo · Carte bancaire</span>
      </div>`,
    );
  }

  async function checkout(planId, btn) {
    if (!btn) return;
    btn.disabled = true;
    btn.textContent = 'Création du paiement…';
    try {
      const data = await API.post('/billing/checkout', { plan: planId });
      if (data.checkout_url) {
        window.location.href = data.checkout_url;
      } else {
        App.toast('Paiement indisponible pour le moment.', 'error');
        btn.disabled = false;
        btn.textContent = 'Réessayer';
      }
    } catch (err) {
      btn.disabled = false;
      btn.textContent = 'Réessayer';
      App.handleApiError(err);
    }
  }

  async function render() {
    if (!plans.length) await fetchPlans();
    // nettoie les blocs injectés hors de #plans-list (trust strip précédent)
    const oldTrust = document.getElementById('pay-trust');
    if (oldTrust) oldTrust.remove();
    renderStatus();
    renderPlans();
  }

  return { render };
})();
