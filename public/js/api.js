// Client API — authentification via Supabase Auth, appels au backend Express
// avec le jeton d'accès Supabase (vérifié côté serveur).
const API = (() => {
  const cfg = window.__SUPABASE_CONFIG__ || {};
  const sb = window.supabase.createClient(cfg.url, cfg.publishableKey);

  async function getSession() {
    const { data } = await sb.auth.getSession();
    return data.session || null;
  }

  async function getToken() {
    const session = await getSession();
    return session?.access_token || null;
  }

  // Transforme un utilisateur Supabase en profil utilisé par l'interface.
  function toProfile(user) {
    if (!user) return null;
    return {
      id: user.id,
      email: user.email || '',
      full_name: user.user_metadata?.full_name || user.email || 'Élève',
    };
  }

  async function request(method, path, body) {
    const headers = { 'Content-Type': 'application/json' };
    const token = await getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    let res;
    try {
      res = await fetch('/api' + path, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new Error('Impossible de joindre le serveur. Vérifie ta connexion.');
    }

    let data = null;
    try {
      data = await res.json();
    } catch {
      /* réponse sans JSON */
    }

    if (!res.ok) {
      const err = new Error(data?.error || 'Une erreur est survenue.');
      err.status = res.status;
      throw err;
    }
    return data;
  }

  // --- Authentification (Supabase Auth) ---
  async function register({ email, full_name, password }) {
    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: { data: { full_name } },
    });
    if (error) throw new Error(translateAuthError(error.message));
    // Si la confirmation d'email est activée, aucune session n'est créée.
    if (!data.session) {
      const e = new Error('Compte créé ! Vérifie ton email pour confirmer ton inscription, puis connecte-toi.');
      e.needsEmailConfirmation = true;
      throw e;
    }
    return { token: data.session.access_token, user: toProfile(data.user) };
  }

  async function login({ email, password }) {
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw new Error(translateAuthError(error.message));
    return { token: data.session.access_token, user: toProfile(data.user) };
  }

  async function logout() {
    await sb.auth.signOut();
  }

  function translateAuthError(msg) {
    const m = String(msg || '').toLowerCase();
    if (m.includes('invalid login credentials')) return 'Email ou mot de passe incorrect.';
    if (m.includes('email not confirmed')) return 'Confirme ton email avant de te connecter (vérifie ta boîte de réception).';
    if (m.includes('already registered') || m.includes('already been registered')) return 'Un compte existe déjà avec cet email.';
    if (m.includes('password should be at least')) return 'Le mot de passe doit contenir au moins 6 caractères.';
    if (m.includes('unable to validate email') || m.includes('invalid email')) return 'Adresse email invalide.';
    if (m.includes('rate limit') || m.includes('too many')) return 'Trop de tentatives. Réessaie dans quelques minutes.';
    return msg || 'Une erreur est survenue.';
  }

  return {
    sb,
    getSession,
    getToken,
    toProfile,
    register,
    login,
    logout,
    get: (p) => request('GET', p),
    post: (p, b) => request('POST', p, b),
    meta: () => request('GET', '/meta'),
    me: () => request('GET', '/auth/me'),
  };
})();
