import config from './config.js';
import { createApp } from './app.js';
import { aiAvailable } from './services/ai.js';

const app = createApp();

app.listen(config.port, () => {
  console.log('');
  console.log('  🎓 Simulateur BEPC Côte d\'Ivoire');
  console.log(`  ➜  http://localhost:${config.port}`);
  console.log(`  ➜  Moteur IA : ${aiAvailable() ? `${config.ai.provider} (${config.ai.model || 'défaut'})` : 'OFF — banque de questions intégrée (mode démo)'}`);
  console.log('');
});
