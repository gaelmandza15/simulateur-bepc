// Vue d'authentification : connexion / inscription.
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
      API.setToken(data.token);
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
      API.setToken(data.token);
      App.state.user = data.user;
      App.enterApp();
    } catch (err) {
      App.handleApiError(err);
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
