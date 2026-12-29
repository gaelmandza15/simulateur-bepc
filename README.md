# 🎓 Simulateur BEPC Côte d'Ivoire

Simulateur d'examen **mobile-first** du BEPC (Brevet d'Études du Premier Cycle), au format **SaaS multi-utilisateurs**.

L'élève ouvre l'outil sur son téléphone, lance une simulation, passe des épreuves virtuelles **générées par IA** selon le programme officiel de 3ème en Côte d'Ivoire, puis obtient :

- sa **note** (moyenne pondérée sur 20) ;
- son **verdict d'admission** (« si l'examen avait lieu aujourd'hui ») avec mention ;
- ses **points forts** et **points faibles** ;
- un **plan de révision** : ce sur quoi travailler et pourquoi (priorisé par coefficient).

> Ce projet transforme la maquette statique `maquette.html` (design + banque de questions ivoiriennes) en application full-stack complète.

---

## ✨ Fonctionnalités

- 🔐 **Comptes élèves** : inscription / connexion email + mot de passe (JWT, mot de passe hashé bcrypt).
- 🧠 **Génération IA** d'épreuves réalistes : QCM **et** questions à **réponse rédigée** (démonstration, justification, rédaction), comme au vrai BEPC.
- 📝 **Correction automatique** : QCM en déterministe, réponses rédigées corrigées par l'IA (note partielle + feedback pédagogique).
- 📊 **Diagnostic IA** : points forts / points faibles / plan de révision personnalisé.
- 🏆 **Historique** des simulations (complètes ou par matière), reprenable.
- 📱 **Mobile-first**, design fidèle à la maquette (jauge de moyenne, couleurs CI).
- ⚡ **Repli automatique** : sans clé IA, l'app utilise la banque de questions intégrée (mode démo, 100 % fonctionnel hors-ligne).

## 🧰 Stack

| Couche      | Techno                                                        |
|-------------|---------------------------------------------------------------|
| Backend     | Node.js + Express                                             |
| Base de données | SQLite natif (`node:sqlite`, **zéro compilation native**) |
| Auth        | JWT (`jsonwebtoken`) + `bcryptjs`                             |
| IA          | OpenAI / Anthropic / Gemini (client unifié, configurable)     |
| Frontend    | HTML + CSS + JavaScript (vanilla, aucune dépendance)          |

---

## 🚀 Démarrage rapide

Prérequis : **Node.js ≥ 22.5** (testé sur Node 24).

```bash
npm install

# (optionnel) configurer l'IA : copier et remplir le fichier .env
copy .env.example .env      # Windows
# cp .env.example .env       # macOS / Linux

npm start
```

Puis ouvre **http://localhost:4000** sur ton téléphone ou navigateur.

> **Sans clé IA** (`.env` vide), l'application fonctionne en **mode démo** : les épreuves sont tirées de la banque de questions ivoirienne intégrée et le diagnostic est calculé de façon déterministe. Tu peux tout tester immédiatement.

## 🤖 Configuration de l'IA

Dans le fichier `.env` :

| Variable         | Description                                              | Exemples                                  |
|------------------|----------------------------------------------------------|-------------------------------------------|
| `AI_PROVIDER`    | `openai`, `anthropic` ou `gemini`                        | `openai`                                  |
| `AI_API_KEY`     | Clé API du fournisseur                                   | `sk-...`                                  |
| `AI_BASE_URL`    | URL de base (optionnel, pour compatibles/self-hosted)    | `https://api.openai.com/v1`               |
| `AI_MODEL`       | Nom du modèle (optionnel, défaut fournisseur)            | `gpt-4o-mini`, `claude-3-5-haiku-latest`  |
| `QUESTIONS_PER_SUBJECT` | Nombre de questions générées par épreuve           | `5`                                       |
| `PASS_MARK`      | Moyenne d'admission sur 20                              | `10`                                      |

**Fournisseurs compatibles** : tout endpoint OpenAI-compatible fonctionne (OpenRouter, Groq, Mistral, DeepSeek, serveur local…). Il suffit de renseigner `AI_BASE_URL`, `AI_MODEL` et `AI_API_KEY` en laissant `AI_PROVIDER=openai`.

**Exemple DeepSeek** (recommandé, excellent rapport qualité/coût) :

```
AI_PROVIDER=openai
AI_API_KEY=sk-xxxx
AI_BASE_URL=https://api.deepseek.com/v1
AI_MODEL=deepseek-chat
```

---

## 🧭 Parcours utilisateur

1. **Inscription / connexion** (email + mot de passe).
2. **Tableau de bord** : lancer une simulation BEPC complète, s'entraîner sur une matière, consulter l'historique.
3. **Passation** : chaque épreuve est générée par l'IA (ou la banque), avec minuteur, navigation question par question, QCM et questions ouvertes.
4. **Correction** : les réponses sont corrigées, la note sur 20 est calculée.
5. **Résultat & diagnostic** : moyenne pondérée, verdict d'admission, mention, relevé par matière, points forts/faibles et plan de révision priorisé.

## 🗂️ Structure du projet

```
SIMULATEUR-BEPC/
├── maquette.html              # Maquette statique d'origine (conservée)
├── server/
│   ├── index.js               # Serveur Express (API + fichiers statiques)
│   ├── config.js              # Chargement de l'environnement
│   ├── db.js                  # Schéma SQLite + connexion
│   ├── data/program.js        # Programme BEPC (matières, coefficients, banque)
│   ├── middleware/auth.js     # Middleware JWT
│   ├── routes/                # auth / simulations / exams
│   └── services/
│       ├── ai.js              # Client IA multi-provider
│       ├── generator.js       # Génération des questions (IA ou banque)
│       ├── grading.js         # Correction (QCM + questions ouvertes)
│       ├── analysis.js        # Diagnostic points forts/faibles
│       └── simulation.js      # Orchestration + cache des résultats
├── public/
│   ├── index.html             # Application (vue auth, dashboard, exam, résultats)
│   ├── css/styles.css         # Design mobile-first
│   └── js/                    # api / app / auth / exam / results
└── data/simulateur.db         # Base SQLite (créée au premier lancement)
```

## 📊 Programme et barème

Le référentiel est centralisé dans `server/data/program.js` (modifiable) :

- chaque matière contient un champ **`program`** listant les **leçons officielles** du programme ivoirien de 3ème (source : **DPFC** — Direction de la Pédagogie et de la Formation Continue, ministère de l'Éducation Nationale, `dpfc-ci.net`) ;
- l'IA génère les épreuves **uniquement à partir de ces leçons** (le prompt lui interdit de sortir du programme officiel) ;
- le champ `bank` sert de repli en mode démo (sans clé IA).

| Matière                  | Coefficient |
|--------------------------|-------------|
| Mathématiques            | 3           |
| Français (Comp. & Orth.) | 3           |
| Physique-Chimie          | 2           |
| SVT                      | 2           |
| Histoire-Géographie      | 2           |
| Anglais                  | 2           |
| EDHC                     | 1           |
| **Total**                | **15**      |

- **Admission** : moyenne générale ≥ 10/20 (`PASS_MARK`, configurable).
- Mentions : Passable (≥10), Assez Bien (≥12), Bien (≥14), Très Bien (≥16).

> Les coefficients et le seuil correspondent au barème usuel du BEPC ivoirien. Ajuste-les librement dans `program.js` et `.env`.

## 🔒 Sécurité

- Mots de passe hashés avec **bcrypt** (12+ tours de sel non requis ici, 10 par défaut).
- Authentification par **JWT** (secret à renseigner via `JWT_SECRET` en production).
- **Limiteur de débit** sur les routes d'authentification (anti brute-force).
- Validation des entrées, requêtes JSON limitées à 1 Mo.
- Chaque épreuve est vérifiée comme appartenant à l'utilisateur connecté (pas d'accès croisé).

## 🏭 Déploiement en production

### Étape 1 — Publier le code sur GitHub

```bash
git init
git add .
git commit -m "Simulateur BEPC CI"
# puis crée un dépôt sur github.com et :
git remote add origin https://github.com/TON-COMPTE/simulateur-bepc.git
git push -u origin main
```

*(Le fichier `.env` est ignoré par `.gitignore` : ta clé IA ne partira jamais dans le dépôt.)*

### Étape 2 — Déployer (choisis UNE plateforme)

**Railway** (le plus simple) :
1. Connecte ton compte GitHub sur [railway.app](https://railway.app) → « New Project » → « Deploy from GitHub » → choisis le dépôt.
2. Railway détecte le `Dockerfile` et déploie automatiquement.
3. **Volume** : dans l'onglet du service → « Volumes » → ajoute un volume monté sur **`/data`** (persistance de la base SQLite).
4. **Variables** : ajoute `JWT_SECRET` (longue chaîne aléatoire) et `AI_API_KEY` (+ `AI_BASE_URL`, `AI_MODEL` selon ton fournisseur). `PORT` est fourni automatiquement.

**Render** :
1. [render.com](https://render.com) → « New » → « Web Service » → connecte le dépôt.
2. Start command : `npm start` (ou build Dockerfile).
3. **Disque persistant** : monte un disque sur **`/data`**.
4. Ajoute les mêmes variables d'environnement.

**Fly.io / VPS** : déploie le Dockerfile (`fly deploy`), monte un volume sur `/data`, renseigne les variables.

### Déployer sur RunPod (pod CPU + volume persistant)

RunPod est pensé pour le GPU/ML, mais l'appli n'a pas besoin de GPU (l'IA est appelée via API). Utilise un **pod CPU** et un **Network Volume** pour la base.

1. **Volume** : dans la console RunPod → « Storage » → « Network Volumes » → crée un volume (ex. 5 Go). Note son chemin de montage (généralement `/workspace`).
2. **Pod** : « Pods » → « Deploy » → choisis un **template CPU** (pas GPU). Dans les réglages :
   - **Expose HTTP Port** : `8000` ;
   - **Environnement** : ajoute `JWT_SECRET`, `AI_API_KEY` (+ `AI_BASE_URL`, `AI_MODEL`), et `PORT=8000`.
3. **Récupérer le code** : dans le terminal du pod (via JupyterLab), clone le dépôt :
   ```bash
   cd /workspace
   git clone https://github.com/TON-COMPTE/simulateur-bepc.git
   cd simulateur-bepc
   ```
4. **Lancer** :
   ```bash
   bash runpod-start.sh
   ```
5. **Accès** : RunPod fournit une URL publique du type `https://<pod-id>-8000.proxy.runpod.net`.

> 💡 **Pense à arrêter le pod quand tu ne l'utilises pas** : le Network Volume conserve la base, mais un pod allumé est facturé en continu.

### Étape 3 — Vérifier

- Ouvre l'URL publique, crée un compte, lance une simulation.
- Les données survivent aux redéploiements grâce au volume `/data`.

### ⚠️ Point important : persistance de la base

La base SQLite est un fichier unique. Sur les PaaS, le disque local est **éphémère** : sans volume persistant monté sur `/data`, les comptes et résultats seraient **effacés à chaque déploiement**. Monte toujours un volume sur `/data` (le code utilise la variable `DATA_DIR`).

### Passage à l'échelle (des milliers d'utilisateurs)

- SQLite en mode WAL suffit largement pour des centaines/milliers d'élèves sur un seul serveur.
- Pour aller au-delà, remplace `db.js` (couche d'accès) par PostgreSQL : les requêtes sont du SQL simple, le reste du code ne change pas.
- Ajoute un reverse proxy (Nginx/Caddy) + HTTPS, et un processus d'exécution avec `node --watch` ou `pm2`.
