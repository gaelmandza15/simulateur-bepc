// Vue de passation d'une épreuve : génération, navigation, minuteur, soumission.
window.Exam = (() => {
  const s = {
    examId: null,
    subjectKey: null,
    subjectName: '',
    coeff: 0,
    durationSec: 300,
    questions: [],
    answers: [],
    currentQIdx: 0,
    timerInterval: null,
    remainingSec: 0,
    submitting: false,
  };

  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

  function fmtTime(sec) {
    const m = String(Math.floor(Math.max(0, sec) / 60)).padStart(2, '0');
    const s2 = String(Math.max(0, sec) % 60).padStart(2, '0');
    return `${m}:${s2}`;
  }

  function applyExam(data) {
    s.examId = data.id ?? s.examId;
    s.subjectKey = data.subject_key;
    s.subjectName = data.subject_name;
    s.coeff = data.coeff;
    s.durationSec = data.durationSec || 300;
    s.questions = data.questions || [];
    s.answers = Array.isArray(data.answers)
      ? data.answers
      : s.questions.map(() => null);
    while (s.answers.length < s.questions.length) s.answers.push(null);
    s.answers = s.answers.slice(0, s.questions.length);
    s.currentQIdx = 0;
    s.submitting = false;
  }

  async function start(examId) {
    s.examId = examId;

    // 1) Tente de reprendre une épreuve déjà générée (progression sauvegardée).
    try {
      const existing = await API.get(`/exams/${examId}`);
      if (existing.status === 'generated' && existing.questions && existing.questions.length) {
        applyExam(existing);
        beginExam();
        return;
      }
    } catch {
      /* on passe à la génération */
    }

    // 2) Sinon, génération d'un sujet neuf par IA.
    document.getElementById('loader-title').textContent = 'Génération de l\'épreuve par IA…';
    document.getElementById('loader-desc').textContent =
      'Sélection des exercices conformes au programme de 3ème (Côte d\'Ivoire) et calibrage du barème officiel.';
    App.showView('loading');

    try {
      const data = await API.post(`/exams/${examId}/generate`);
      applyExam(data);
      beginExam();
    } catch (err) {
      App.handleApiError(err);
      if (App.state.simulation?.id) App.loadHub();
      else App.backHome();
    }
  }

  async function saveProgress() {
    try {
      await API.post(`/exams/${s.examId}/save`, { answers: s.answers });
    } catch {
      /* sauvegarde best-effort */
    }
  }

  function exit() {
    if (!window.confirm("Quitter l'épreuve ? Ta progression sera sauvegardée et tu pourras reprendre plus tard.")) {
      return;
    }
    clearInterval(s.timerInterval);
    saveProgress();
    if (App.state.simulation?.type === 'subject') App.backHome();
    else App.loadHub();
  }

  function beginExam() {
    document.getElementById('exam-subject-name').textContent = s.subjectName;
    document.getElementById('exam-subject-meta').textContent =
      `Coefficient ${s.coeff} — Programme 3ème CI — ${s.questions.length} exercices`;

    clearInterval(s.timerInterval);
    s.remainingSec = s.durationSec;
    updateTimer();
    s.timerInterval = setInterval(() => {
      s.remainingSec--;
      updateTimer();
      if (s.remainingSec <= 0) {
        clearInterval(s.timerInterval);
        submit();
      }
    }, 1000);

    renderQuestion();
    App.showView('exam');
  }

  function updateTimer() {
    const el = document.getElementById('exam-timer-val');
    el.textContent = fmtTime(s.remainingSec);
    const wrap = el.closest('.exam-timer');
    wrap.classList.toggle('urgent', s.remainingSec <= 30);
  }

  function renderQuestion() {
    const q = s.questions[s.currentQIdx];
    const answered = s.answers[s.currentQIdx];

    // Stepper
    const stepper = document.getElementById('q-step-indicator');
    stepper.innerHTML = '';
    s.questions.forEach((_, idx) => {
      const dot = document.createElement('div');
      dot.className = 'q-step-dot';
      if (idx === s.currentQIdx) dot.classList.add('active');
      else if (s.answers[idx] !== null && s.answers[idx] !== '') dot.classList.add('answered');
      stepper.appendChild(dot);
    });

    const pts = q.points || 1;
    document.getElementById('q-topic-tag').textContent =
      `Question ${s.currentQIdx + 1}/${s.questions.length} — ${q.topic || 'Chapitre'} · ${pts} pt${pts > 1 ? 's' : ''}`;

    const ctxEl = document.getElementById('q-context');
    if (q.context) {
      ctxEl.textContent = q.context;
      ctxEl.style.display = 'block';
    } else {
      ctxEl.style.display = 'none';
    }

    document.getElementById('q-text').textContent = q.question;

    const optionsEl = document.getElementById('options-list');
    const openWrap = document.getElementById('open-answer-wrap');
    optionsEl.innerHTML = '';

    if (q.type === 'open') {
      optionsEl.style.display = 'none';
      openWrap.style.display = '';
      const ta = document.getElementById('open-answer');
      document.getElementById('open-hint').textContent =
        `Réponse rédigée (${q.points || 2} pts) — justifie et détaille ton raisonnement`;
      ta.value = answered || '';
      ta.oninput = () => {
        s.answers[s.currentQIdx] = ta.value;
        updateNav();
      };
    } else {
      optionsEl.style.display = '';
      openWrap.style.display = 'none';
      (q.options || []).forEach((optText, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `option-btn ${answered === idx ? 'selected' : ''}`;
        btn.innerHTML = `<span class="opt-letter">${LETTERS[idx]}</span><span>${optText}</span>`;
        btn.addEventListener('click', () => {
          s.answers[s.currentQIdx] = idx;
          renderQuestion();
        });
        optionsEl.appendChild(btn);
      });
    }

    updateNav();
  }

  function updateNav() {
    const answered = s.answers[s.currentQIdx];
    const isLast = s.currentQIdx === s.questions.length - 1;
    const hasAnswer = answered !== null && answered !== '';

    document.getElementById('btn-prev-q').disabled = s.currentQIdx === 0;
    const nextBtn = document.getElementById('btn-next-q');
    nextBtn.disabled = !hasAnswer;
    nextBtn.textContent = isLast ? "Valider l'épreuve" : 'Suivant';
  }

  function goNext() {
    const answered = s.answers[s.currentQIdx];
    const hasAnswer = answered !== null && answered !== '';
    if (!hasAnswer) return;

    if (s.currentQIdx < s.questions.length - 1) {
      s.currentQIdx++;
      renderQuestion();
    } else {
      submit();
    }
  }

  function goPrev() {
    if (s.currentQIdx > 0) {
      s.currentQIdx--;
      renderQuestion();
    }
  }

  async function submit() {
    if (s.submitting) return;
    s.submitting = true;
    clearInterval(s.timerInterval);

    document.getElementById('loader-title').textContent = 'Correction de ton épreuve…';
    document.getElementById('loader-desc').textContent =
      `Analyse de tes réponses en ${s.subjectName} par l'IA.`;
    App.showView('loading');

    try {
      const data = await API.post(`/exams/${s.examId}/submit`, { answers: s.answers });
      App.toast(`${s.subjectName} : ${data.score20.toFixed(2)} / 20`, 'success');

      if (App.state.simulation?.type === 'subject') {
        App.finishAll();
      } else {
        App.loadHub();
      }
    } catch (err) {
      s.submitting = false;
      App.handleApiError(err);
      App.loadHub();
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('btn-prev-q').addEventListener('click', goPrev);
    document.getElementById('btn-next-q').addEventListener('click', goNext);
    document.getElementById('btn-quit-exam').addEventListener('click', exit);
  });

  return { start, exit };
})();
