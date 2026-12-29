import { createAnonClient, createUserClient } from '../supabase.js';

// Vérifie le jeton JWT Supabase et attache l'utilisateur + un client
// Supabase scopé (RLS) à la requête.
export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Authentification requise.' });
  }

  try {
    const anon = createAnonClient();
    const { data, error } = await anon.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ error: 'Session invalide ou expirée.' });
    }

    req.user = {
      id: data.user.id,
      email: data.user.email || '',
      full_name: data.user.user_metadata?.full_name || data.user.email || 'Élève',
    };
    req.supabase = createUserClient(token);
    next();
  } catch (err) {
    console.error('[auth]', err.message);
    return res.status(401).json({ error: 'Session invalide ou expirée.' });
  }
}
