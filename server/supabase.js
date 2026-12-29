import { createClient } from '@supabase/supabase-js';
import config from './config.js';

// Client "anon" (clé publishable) : sert notamment à vérifier un jeton JWT.
export function createAnonClient() {
  return createClient(config.supabaseUrl, config.supabasePublishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// Client lié à un utilisateur : envoie son jeton JWT pour que la Row Level
// Security de Supabase limite l'accès à ses propres données.
export function createUserClient(token) {
  return createClient(config.supabaseUrl, config.supabasePublishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
}
