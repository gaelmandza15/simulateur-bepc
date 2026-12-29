import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Les comptes (inscription / connexion / déconnexion) sont gérés directement
// par Supabase Auth côté frontend. Le backend expose seulement le profil
// déduit du jeton JWT vérifié.
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
