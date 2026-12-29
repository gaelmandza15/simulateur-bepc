// Vue d'authentification : connexion / inscription.
// Les comptes sont gérés par Supabase Auth (via API, voir api.js).
window.Auth = (() => {
  function showTab(mode) {
    const login = mode === 'login';
    document.getElementById('tab-login').classList.toggle('active', login);
    document.getElementById('tab-register').classList.toggle('active', !login);
    document.getElementById('form-login').style.display = login ? '' : 'none';
    document.getElementById('form-register').style.display = login ? 'none' : '';
  }

  function setBusy(btn, busy, label) {
    btn.disabled = busy;
    btn.textContent = busy ? 'Veuillez patienter…' : label;
  }

  async function onLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const btn = e.target.querySelector('button[type="submit"]');
    setBusy(btn, true, 'Se connecter');
    try {
      const data = await API.login({ email, password });
      App.state.user = data.user;
      document.getElementById('login-password').value = '';
      App.enterApp();
    } catch (err) {
      App.handleApiError(err);
    } finally {
      setBusy(btn, false, 'Se connecter');
    }
  }

  async function onRegister(e) {
    e.preventDefault();
    const full_name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    const btn = e.target.querySelector('button[type="submit"]');
    setBusy(btn, true, 'Créer mon compte');
    try {
      const data = await API.register({ email, full_name, password });
      App.state.user = data.user;
      document.getElementById('reg-password').value = '';
      App.enterApp();
    } catch (err) {
      if (err.needsEmailConfirmation) {
        // Confirmation d'email activée sur le projet Supabase : pas de session
        // tant que l'élève n'a pas cliqué sur le lien reçu par email.
        document.getElementById('reg-password').value = '';
        showTab('login');
        document.getElementById('login-email').value = email;
        App.toast(err.message, 'error');
      } else {
        App.handleApiError(err);
      }
    } finally {
      setBusy(btn, false, 'Créer mon compte');
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('tab-login').addEventListener('click', () => showTab('login'));
    document.getElementById('tab-register').addEventListener('click', () => showTab('register'));
    document.getElementById('form-login').addEventListener('submit', onLogin);
    document.getElementById('form-register').addEventListener('submit', onRegister);
  });

  return { showTab };
})();
