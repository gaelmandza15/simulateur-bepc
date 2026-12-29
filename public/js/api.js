// Client API — gère le token JWT et les appels au backend.
const API = (() => {
  let token = localStorage.getItem('bepc_token') || null;

  function getToken() {
    return token;
  }

  function setToken(t) {
    token = t;
    if (t) localStorage.setItem('bepc_token', t);
    else localStorage.removeItem('bepc_token');
  }

  async function request(method, path, body) {
    const headers = { 'Content-Type': 'application/json' };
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

  return {
    getToken,
    setToken,
    get: (p) => request('GET', p),
    post: (p, b) => request('POST', p, b),
    meta: () => request('GET', '/meta'),
    register: (b) => request('POST', '/auth/register', b),
    login: (b) => request('POST', '/auth/login', b),
    me: () => request('GET', '/auth/me'),
  };
})();
