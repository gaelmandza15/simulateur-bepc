// Point d'entrée serverless Vercel : toutes les routes /api/* arrivent ici.
import { createApp } from '../server/app.js';

const app = createApp();

export default app;
