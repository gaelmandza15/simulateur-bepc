// Vue des offres / abonnement : affiche les formules, gère le checkout SasPay.
window.Billing = (() => {
  let plans = [];
  let status = null;

  const PRICE_FMT = new Intl.NumberFormat('fr-FR');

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
    el.innerHTML = `
      <div class="billing-current">
        <span class="bc-plan">Formule actuelle : <strong>${names[b.plan] || b.plan}</strong></span>
        <span class="bc-exp">${exp}</span>
        <span class="bc-quota">Simulations complètes restantes : ${fullTxt} · Épreuves isolées restantes : ${subjTxt}</span>
      </div>`;
  }

  function renderPlans() {
    const list = document.getElementById('plans-list');
    if (!list) return;
    list.innerHTML = '';
    const b = App.state.billing;

    plans.forEach((p) => {
      const isCurrent = b && b.plan === p.id;
      const price = p.price === 0
        ? '<strong>Gratuit</strong>'
        : `<strong>${PRICE_FMT.format(p.price)} FCFA</strong><span class="plan-interval"> / ${p.interval === 'quarter' ? '3 mois' : 'mois'}</span>`;

      const card = document.createElement('div');
      card.className = `plan-card ${isCurrent ? 'current' : ''}`;
      card.innerHTML = `
        <div class="plan-head">
          <h3>${p.name}</h3>
          ${isCurrent ? '<span class="plan-tag">Actuel</span>' : ''}
        </div>
        <p class="plan-tagline">${p.tagline}</p>
        <div class="plan-price">${price}</div>
        <ul class="plan-features">
          ${p.features.map((f) => `<li>${f}</li>`).join('')}
        </ul>
        <div class="plan-cta"></div>`;

      const cta = card.querySelector('.plan-cta');
      if (isCurrent && p.tier > 0) {
        cta.innerHTML = '<span class="btn btn-ghost btn-block">Abonnement actif</span>';
      } else if (p.price === 0) {
        cta.innerHTML = '<span class="btn btn-outline btn-block">Offre de base</span>';
      } else if (p.tier > 0) {
        const btn = document.createElement('button');
        btn.className = 'btn btn-primary btn-block';
        btn.textContent = isCurrent ? 'Prolonger' : 'Choisir cette formule';
        btn.addEventListener('click', () => checkout(p.id, btn));
        cta.appendChild(btn);
      }
      list.appendChild(card);
    });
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
        btn.textContent = 'Choisir cette formule';
      }
    } catch (err) {
      btn.disabled = false;
      btn.textContent = 'Choisir cette formule';
      App.handleApiError(err);
    }
  }

  async function render() {
    if (!plans.length) await fetchPlans();
    renderStatus();
    renderPlans();
  }

  return { render };
})();
