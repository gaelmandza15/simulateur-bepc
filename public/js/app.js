// Contrôleur principal : état global, navigation entre vues, tableau de bord.
window.App = (() => {
  const state = {
    user: null,
    meta: null,
    subjects: [],
    simulation: null, // { id, type, subject_key }
    billing: null,    // { plan, tier, quota, expires_at }
  };

  const ICONS = {
    maths: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 19L20 5"/><path d="M4 5h6v6"/><circle cx="16.5" cy="16.5" r="3.5"/></svg>',
    francais: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    pc: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M9 3h6"/><path d="M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/></svg>',
    svt: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>',
    hg: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    anglais: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    edhc: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  };

  const views = ['auth', 'home', 'hub', 'loading', 'exam', 'billing', 'results'].reduce((acc, k) => {
    acc[k] = document.getElementById('view-' + k);
    return acc;
  }, {});

  function showView(key) {
    Object.values(views).forEach((v) => v && v.classList.remove('active'));
    if (views[key]) views[key].classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  let toastTimer = null;
  function toast(msg, type = '') {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.className = 'toast show ' + type;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.className = 'toast';
    }, 3200);
  }

  function icon(key) {
    return ICONS[key] || ICONS.maths;
  }

  function initials(name) {
    const parts = (name || '?').trim().split(/\s+/);
    return (parts[0]?.[0] || '?').toUpperCase() + (parts[1]?.[0] || '').toUpperCase();
  }

  function handleApiError(err) {
    if (err.status === 401) {
      logout(true);
      return;
    }
    toast(err.message || 'Une erreur est survenue.', 'error');
  }

  async function logout(expired) {
    try {
      await API.logout();
    } catch {
      /* déconnexion locale quand même */
    }
    state.user = null;
    state.billing = null;
    renderPlanBar();
    document.getElementById('btn-logout').style.display = 'none';
    if (expired) toast('Session expirée, reconnecte-toi.', 'error');
    showView('auth');
  }

  async function init() {
    // Charge toujours les métadonnées (affichage non-connecté compris).
    try {
      const meta = await API.meta();
      state.meta = meta;
      state.subjects = meta.subjects || [];
      document.getElementById('meta-count').textContent = meta.subjects?.length || 7;
      document.getElementById('meta-pass').textContent = `${meta.passMark} / 20`;
    } catch (e) {
      /* l'app reste fonctionnelle */
    }

    // Session Supabase existante ? On la valide auprès du backend.
    if (await API.getSession()) {
      try {
        const { user } = await API.me();
        state.user = user;
        enterApp();
        return;
      } catch {
        await API.logout();
      }
    }
    showView('auth');
  }

  function enterApp() {
    document.getElementById('btn-logout').style.display = 'inline-flex';
    renderHome();
    showView('home');
    loadBilling();
  }

  async function renderHome() {
    const u = state.user;
    document.getElementById('home-hello').textContent = `Bonjour, ${u.full_name.split(' ')[0]} 👋`;
    document.getElementById('home-avatar').textContent = initials(u.full_name);
    renderPracticeList();
    await renderHistory();
    if (!state.billing) renderPlanBar();
  }

  async function loadBilling() {
    try {
      const data = await API.get('/billing/status');
      state.billing = data;
      renderPlanBar();
      if (Billing && Billing.render) Billing.render();
    } catch {
      /* abonnement indisponible : on continue sans */
    }
  }

  function planLabel() {
    const b = state.billing;
    if (!b) return '';
    const names = {
      decouverte: 'Découverte',
      essentiel: 'Essentiel',
      reussite: 'Réussite',
      pass_trimestre: 'Pass Trimestre',
    };
    return names[b.plan] || b.plan;
  }

  function renderPlanBar() {
    const bar = document.getElementById('home-plan-bar');
    if (!bar) return;
    const b = state.billing;
    if (!b) {
      bar.innerHTML = '<div class="plan-badge">Formule : chargement…</div>';
      return;
    }
    const exp = b.expires_at
      ? ` — jusqu'au ${new Date(b.expires_at).toLocaleDateString('fr-FR')}`
      : '';
    bar.innerHTML = `
      <div class="plan-badge">Formule <strong>${planLabel()}</strong>${exp}</div>
      <button id="btn-upgrade" class="btn btn-outline btn-sm">Gérer mon abonnement</button>`;
    bar.querySelector('#btn-upgrade').addEventListener('click', () => goBilling());
  }

  function goBilling(message) {
    if (message) App.toast(message, 'error');
    if (Billing && Billing.render) Billing.render();
    showView('billing');
  }

  function renderPracticeList() {
    const el = document.getElementById('practice-list');
    el.innerHTML = '';
    state.subjects.forEach((s) => {
      const item = document.createElement('div');
      item.className = 'practice-item';
      item.innerHTML = `
        <div class="subject-icon">${icon(s.key)}</div>
        <div class="pi-info">
          <h4>${s.name}</h4>
          <span>Coefficient ${s.coeff} — ${s.durationSec >= 60 ? Math.round(s.durationSec / 60) + ' min' : s.durationSec + 's'}</span>
        </div>
        <span class="practice-arrow">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="9 18 15 12 9 6"/></svg>
        </span>`;
      item.addEventListener('click', () => startSubjectPractice(s.key));
      el.appendChild(item);
    });
  }

  async function renderHistory() {
    const el = document.getElementById('history-list');
    el.innerHTML = '<div class="empty-state">Chargement…</div>';
    try {
      const { simulations } = await API.get('/simulations');
      if (!simulations.length) {
        el.innerHTML = '<div class="empty-state">Aucune simulation pour l\'instant. Lance ta première simulation BEPC ! 🎓</div>';
        return;
      }
      el.innerHTML = '';
      simulations.forEach((sim) => {
        const item = document.createElement('div');
        item.className = 'history-item';
        let badge;
        if (sim.status !== 'completed') {
          badge = `<span class="hi-badge wip">En cours · ${sim.exams_done}/${sim.exams_total}</span>`;
        } else if (sim.verdict === 'admitted') {
          badge = `<span class="hi-badge done">Admis · ${sim.avg.toFixed(2)}/20</span>`;
        } else {
          badge = `<span class="hi-badge fail">${sim.avg.toFixed(2)}/20</span>`;
        }
        const label = sim.type === 'subject' ? `Entraînement — ${sim.subject_name}` : 'Simulation BEPC complète';
        const raw = sim.created_at || '';
        const parsed = new Date(raw.includes('T') ? raw : raw.replace(' ', 'T') + 'Z');
        const date = raw && !isNaN(parsed) ? parsed.toLocaleDateString('fr-FR') : '';
        item.innerHTML = `
          <div class="hi-left">
            <h4>${label}</h4>
            <span>${date}</span>
          </div>${badge}`;
        item.addEventListener('click', () => openSimulation(sim.id));
        el.appendChild(item);
      });
    } catch (err) {
      el.innerHTML = '<div class="empty-state">Impossible de charger l\'historique.</div>';
    }
  }

  async function openSimulation(simId) {
    state.simulation = { id: simId };
    await loadHub();
  }

  async function startFullSimulation() {
    // Si une simulation complète est déjà en cours, on la reprend au lieu d'en
    // créer une nouvelle (évite de saturer le quota par des doublons).
    try {
      const { simulations } = await API.get('/simulations');
      const existing = simulations.find((s) => s.type === 'full' && s.status !== 'completed');
      if (existing) {
        state.simulation = { id: existing.id, type: 'full' };
        await loadHub();
        showView('hub');
        return;
      }
    } catch {
      /* on continue sur la création */
    }

    toast('Création de la session…');
    try {
      const sim = await API.post('/simulations', { type: 'full' });
      state.simulation = sim;
      await loadHub();
      showView('hub');
    } catch (err) {
      if (err.status === 402) return goBilling(err.message);
      handleApiError(err);
    }
  }

  async function startSubjectPractice(subjectKey) {
    toast('Création de l\'épreuve…');
    try {
      const sim = await API.post('/simulations', { type: 'subject', subject: subjectKey });
      state.simulation = sim;
      const detail = await API.get(`/simulations/${sim.id}`);
      const exam = detail.exams[0];
      if (exam) {
        await Exam.start(exam.id);
      } else {
        throw new Error('Épreuve introuvable.');
      }
    } catch (err) {
      if (err.status === 402) return goBilling(err.message);
      handleApiError(err);
    }
  }

  async function loadHub() {
    const simId = state.simulation.id;
    document.getElementById('loader-title').textContent = 'Chargement de la session…';
    document.getElementById('loader-desc').textContent = 'Récupération de tes épreuves BEPC.';
    showView('loading');
    try {
      const detail = await API.get(`/simulations/${simId}`);
      renderHub(detail.exams);

      // Simulation complète terminée : on affiche directement le résultat
      // (le verdict d'admission apparaît sans étape supplémentaire).
      const type = detail.simulation?.type || state.simulation?.type;
      const allDone =
        detail.exams.length > 0 && detail.exams.every((e) => e.status === 'completed');
      if (type === 'full' && allDone) {
        finishAll();
        return;
      }

      showView('hub');
    } catch (err) {
      handleApiError(err);
      showView('home');
    }
  }

  function renderHub(exams) {
    document.getElementById('hub-greeting').textContent =
      state.simulation.type === 'subject' ? 'Entraînement ciblé' : `Session BEPC — ${state.user.full_name.split(' ')[0]}`;

    const listEl = document.getElementById('subject-list');
    listEl.innerHTML = '';
    let doneCount = 0;
    const total = exams.length;

    exams.forEach((exam) => {
      if (exam.status === 'completed') doneCount++;
      const item = document.createElement('div');
      item.className = `subject-item ${exam.status === 'completed' ? 'done' : ''}`;
      item.innerHTML = `
        <div class="subject-left">
          <div class="subject-icon">${icon(exam.subject_key)}</div>
          <div class="subject-info">
            <h3>${exam.subject_name}</h3>
            <span>Coefficient ${exam.coeff}${exam.questions_count ? ` — ${exam.questions_count} exercices IA` : ''}</span>
          </div>
        </div>
        <div class="subject-status">
          ${exam.status === 'completed' ? `${exam.score20.toFixed(1)} / 20` : exam.status === 'generated' ? 'Reprendre' : 'Commencer'}
        </div>`;
      item.addEventListener('click', () => Exam.start(exam.id));
      listEl.appendChild(item);
    });

    document.getElementById('hub-progress-text').textContent = `${doneCount} / ${total} terminées`;
    document.getElementById('hub-progress-fill').style.width = `${(doneCount / total) * 100}%`;

    const finishBtn = document.getElementById('btn-finish-all');
    finishBtn.disabled = doneCount < total;
  }

  async function finishAll() {
    const simId = state.simulation.id;
    document.getElementById('loader-title').textContent = 'Correction et diagnostic IA…';
    document.getElementById('loader-desc').textContent = 'Calcul de ta moyenne pondérée BEPC et analyse de tes compétences par chapitre.';
    showView('loading');
    try {
      const { result } = await API.get(`/simulations/${simId}/result`);
      Results.render(result);
    } catch (err) {
      handleApiError(err);
      showView('hub');
    }
  }

  function backHome() {
    renderHome();
    showView('home');
  }

  // --- Liaison des événements globaux ---
  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('btn-start-sim').addEventListener('click', startFullSimulation);
    document.getElementById('btn-finish-all').addEventListener('click', finishAll);
    document.getElementById('btn-abandon').addEventListener('click', backHome);
    document.getElementById('btn-restart').addEventListener('click', backHome);
    document.getElementById('btn-logout').addEventListener('click', () => logout(false));
    document.getElementById('btn-billing-back').addEventListener('click', backHome);

    init();
  });

  return {
    state,
    showView,
    toast,
    handleApiError,
    icon,
    logout,
    enterApp,
    renderHome,
    renderHub,
    finishAll,
    loadHub,
    backHome,
    goBilling,
    loadBilling,
    planLabel,
  };
})();
