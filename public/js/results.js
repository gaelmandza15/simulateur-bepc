// Vue des résultats : jauge, verdict, relevé de notes, diagnostic IA.
window.Results = (() => {
  function esc(str) {
    return String(str ?? '');
  }

  function render(result) {
    const avg = Math.max(0, Math.min(20, result.avg));
    const angle = -90 + (avg / 20) * 180;
    document.getElementById('result-needle').setAttribute('transform', `rotate(${angle.toFixed(1)} 110 110)`);

    document.getElementById('res-avg').textContent = avg.toFixed(2);
    document.getElementById('res-points').textContent =
      `Total pondéré : ${result.totalWeighted.toFixed(1)} / ${result.maxPoints} points (Seuil : ${result.passThreshold} pts)`;

    const firstName = App.state.user?.full_name?.split(' ')[0] || 'Candidat';
    const banner = document.getElementById('res-verdict-banner');
    const sub = document.getElementById('res-verdict-sub');

    // Offre Découverte : le verdict d'admission est verrouillé (s'abonner pour le voir).
    if (result.locked?.verdict) {
      banner.className = 'verdict-banner locked';
      banner.textContent = '🔒 Verdict verrouillé';
      sub.textContent = 'Passe à une formule payante pour découvrir si tu es admis(e) ou ajourné(e) au BEPC.';
      const btn = document.createElement('button');
      btn.className = 'btn btn-primary btn-block';
      btn.style.marginTop = '12px';
      btn.textContent = 'Débloquer mon verdict';
      btn.addEventListener('click', () => App.goBilling());
      sub.insertAdjacentElement('afterend', btn);
    } else if (result.type === 'subject') {
      const subject = result.subjects[0];
      const ok = subject.score20 >= (result.passMark ?? 10);
      banner.className = `verdict-banner ${ok ? 'admitted' : 'failed'}`;
      banner.textContent = ok ? `MATIÈRE VALIDÉE — ${subject.name}` : `MATIÈRE À REVOIR — ${subject.name}`;
      sub.textContent = ok
        ? `${firstName}, tu valides ${subject.name} avec ${subject.score20.toFixed(2)}/20 (seuil ${result.passMark ?? 10}/20). Continue sur cette lancée !`
        : `${firstName}, tu as obtenu ${subject.score20.toFixed(2)}/20 en ${subject.name} (coefficient ${subject.coeff}). Retravaille cette matière pour dépasser ${result.passMark ?? 10}/20.`;
    } else if (result.verdict === 'admitted') {
      banner.className = 'verdict-banner admitted';
      banner.textContent = `ADMIS AU BEPC — Mention ${result.mention || 'Passable'}`;
      sub.textContent =
        `${firstName}, si l'examen avait lieu aujourd'hui, tu serais déclaré(e) admis(e) avec ${result.margin.toFixed(1)} points d'avance sur la barre d'admission.`;
    } else {
      banner.className = 'verdict-banner failed';
      banner.textContent = "AJOURNÉ (NON ADMIS AUJOURD'HUI)";
      sub.textContent =
        `${firstName}, si l'examen avait lieu aujourd'hui, il te manquerait ${Math.abs(result.margin).toFixed(1)} points pour atteindre les ${result.passThreshold} points exigés (${result.passMark}/20).`;
    }

    renderGrades(result.subjects);
    renderStrengthsWeaknesses(result.analysis);
    renderPlan(result);
    renderCorrections(result);

    App.showView('results');
  }

  function renderGrades(subjects) {
    const card = document.getElementById('res-grades-card');
    card.innerHTML = '';
    subjects.forEach((item) => {
      let cls = 'mid';
      if (item.score20 >= 12) cls = 'good';
      else if (item.score20 < 10) cls = 'low';

      const row = document.createElement('div');
      row.className = 'grade-row';
      row.innerHTML = `
        <div class="grade-row-left">
          <strong>${esc(item.name)}</strong>
          <span>Coeff. ${item.coeff} — ${item.weighted.toFixed(1)} pts / ${item.maxPoints}</span>
        </div>
        <span class="grade-pill ${cls}">${item.score20.toFixed(2)} / 20</span>`;
      card.appendChild(row);
    });
  }

  function renderStrengthsWeaknesses(analysis) {
    const swList = document.getElementById('res-sw-list');
    swList.innerHTML = '';
    const strengths = analysis.strengths || [];
    const weaknesses = analysis.weaknesses || [];

    if (strengths.length === 0) {
      swList.innerHTML += `
        <div class="diag-item strength">
          <span class="diag-tag">Point d'appui</span>
          <h4>Base homogène à consolider</h4>
          <p>Aucune matière ne dépasse encore 13/20, mais tes acquis partiels montrent que quelques révisions ciblées suffiront pour basculer au-dessus de la moyenne.</p>
        </div>`;
    } else {
      strengths.forEach((st) => {
        swList.innerHTML += `
          <div class="diag-item strength">
            <span class="diag-tag">Point fort</span>
            <h4>${esc(st.title)}</h4>
            <p>${esc(st.desc)}</p>
          </div>`;
      });
    }

    if (weaknesses.length === 0) {
      swList.innerHTML += `
        <div class="diag-item strength">
          <span class="diag-tag">Équilibre général</span>
          <h4>Aucune matière sous 10/20</h4>
          <p>Tu valides toutes les disciplines. Concentre-toi maintenant sur le perfectionnement pour viser une mention supérieure.</p>
        </div>`;
    } else {
      weaknesses.forEach((w) => {
        swList.innerHTML += `
          <div class="diag-item weakness">
            <span class="diag-tag">Point faible critique</span>
            <h4>${esc(w.title)}</h4>
            <p>${esc(w.desc)}</p>
          </div>`;
      });
    }
  }

  function upsell(text) {
    return `
      <div class="diag-item upsell">
        <span class="diag-tag">Bonus · formules payantes</span>
        <h4>Va plus loin</h4>
        <p>${text}</p>
        <button class="btn btn-outline btn-block" id="btn-upsell">Voir les formules</button>
      </div>`;
  }

  function bindUpsell(container) {
    const b = container.querySelector('#btn-upsell');
    if (b) b.addEventListener('click', () => App.goBilling());
  }

  function renderPlan(result) {
    const planList = document.getElementById('res-plan-list');
    planList.innerHTML = '';
    const analysis = result.analysis || {};

    if (result.locked?.plan) {
      planList.innerHTML = upsell('Ton verdict et tes notes sont déjà affichés plus haut. Les formules payantes ajoutent le plan de révision personnalisé, priorisé par coefficient.');
      bindUpsell(planList);
      return;
    }

    const plan = analysis.plan || [];

    if (plan.length === 0) {
      planList.innerHTML = `
        <div class="diag-item plan">
          <span class="diag-tag">Maintien du niveau</span>
          <h4>Entraînement aux annales chronométrées</h4>
          <p>Tu as répondu juste à l'ensemble des exercices générés. Continue avec des sujets complets de rédaction en Français et de démonstration en Mathématiques.</p>
        </div>`;
      return;
    }

    plan.forEach((act, idx) => {
      planList.innerHTML += `
        <div class="diag-item plan">
          <span class="diag-tag">Priorité ${idx + 1} — ${esc(act.subject)} (Coeff. ${esc(act.coeff)})</span>
          <h4>Travailler : ${esc(act.topic)}</h4>
          <p><strong>Pourquoi :</strong> ${esc(act.why)}</p>
          <p style="margin-top:6px;"><strong>Correction ciblée :</strong> ${esc(act.remediation)}</p>
        </div>`;
    });
  }

  function renderCorrections(result) {
    const list = document.getElementById('res-corrections');
    list.innerHTML = '';

    if (result.locked?.corrections) {
      list.innerHTML = upsell('Les formules payantes ajoutent la correction détaillée de chaque exercice échoué.');
      bindUpsell(list);
      return;
    }

    const corrections = result.corrections || [];
    if (corrections.length === 0) {
      list.innerHTML = `
        <div class="diag-item strength">
          <span class="diag-tag">Aucun échec</span>
          <h4>Rien à corriger</h4>
          <p>Tu as réussi l'ensemble des exercices de cette simulation. Continue sur cette lancée !</p>
        </div>`;
      return;
    }

    corrections.forEach((c) => {
      list.innerHTML += `
        <div class="diag-item correction">
          <span class="diag-tag">${esc(c.subject)} — Coeff. ${esc(c.coeff)}</span>
          <h4>${esc(c.topic)}</h4>
          <p class="corr-q"><strong>Exercice :</strong> ${esc(c.question)}</p>
          <p class="corr-a"><strong>Ta réponse :</strong> ${esc(c.answer)}</p>
          <p class="corr-f"><strong>Correction :</strong> ${esc(c.feedback)}</p>
        </div>`;
    });
  }

  return { render };
})();
