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

- 🔐 **Comptes élèves** : inscription / connexion email + mot de passe via **Supabase Auth**.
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
| Base de données | **Supabase PostgreSQL** (accès via `@supabase/supabase-js`, Row Level Security) |
| Auth        | **Supabase Auth** (JWT vérifié côté serveur)                  |
| IA          | OpenAI / Anthropic / Gemini (client unifié, configurable)     |
| Frontend    | HTML + CSS + JavaScript (vanilla, aucune dépendance)          |

---

## 🚀 Démarrage rapide

Prérequis : **Node.js ≥ 22.5** (testé sur Node 24).

```bash
npm install

# Copier et remplir le fichier .env (IA + Supabase)
copy .env.example .env      # Windows
# cp .env.example .env       # macOS / Linux

# Appliquer les migrations SQL sur le projet Supabase
npm run db:migrate

npm start
```

### 🔑 Variables Supabase (dans `.env`, jamais commité)

| Variable | Rôle |
|---|---|
| `SUPABASE_URL` | URL du projet (`https://<ref>.supabase.co`) |
| `SUPABASE_PUBLISHABLE_KEY` | Clé publishable (publique, utilisée côté navigateur et serveur) |
| `SUPABASE_DATABASE_URL` | Chaîne Postgres (pooler) — **secret**, utilisée uniquement par `npm run db:migrate` |

Les tables (`simulations`, `exams`) sont définies dans `supabase/migrations/` et protégées par **Row Level Security** : chaque élève ne lit et n'écrit que ses propres données.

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
│   ├── supabase.js            # Clients Supabase (anon + scopé utilisateur)
│   ├── data/program.js        # Programme BEPC (matières, coefficients, banque)
│   ├── middleware/auth.js     # Vérification du jeton Supabase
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
│   ├── vendor/supabase.js     # Bundle navigateur @supabase/supabase-js
│   └── js/                    # api / app / auth / exam / results
├── scripts/migrate.mjs        # Applique supabase/migrations/*.sql
└── supabase/
    ├── config.jsonc           # Config CLI Supabase
    └── migrations/            # Schéma PostgreSQL (tables + RLS)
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

- Comptes et mots de passe gérés par **Supabase Auth** (hashage et politiques gérés par Supabase).
- Le backend vérifie chaque **JWT Supabase** (`auth.getUser`) avant toute route protégée.
- **Row Level Security** activée sur `simulations` et `exams` : un élève ne peut accéder qu'à ses propres lignes, même si un identifiant est deviné.
- **Limiteur de débit** sur les routes d'authentification (anti brute-force).
- La clé IA (`AI_API_KEY`) et la chaîne Postgres (`SUPABASE_DATABASE_URL`) restent **côté serveur uniquement**.
- Validation des entrées, requêtes JSON limitées à 1 Mo.

## 🏭 Déploiement en production

La base et l'authentification étant sur **Supabase** (hébergées), il ne reste qu'à déployer le serveur Node + le frontend statique :

1. **GitHub** : pousser le dépôt (`.env` est ignoré par `.gitignore`).
2. **Hébergeur** (Railway, Render, Fly.io, VPS, RunPod…) : déployer avec le `Dockerfile` fourni.
3. **Variables d'environnement** à définir sur l'hébergeur :
   - `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`
   - `AI_PROVIDER`, `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`
   - `PORT` (fourni par l'hébergeur en général)
**Vercel (déployé)** : l'app est en ligne sur https://simulateur-bepc.vercel.app. Le frontend est servi par le CDN Vercel (public/), et toutes les routes /api/* sont exécutées par la fonction serverless pi/index.js (qui réutilise server/app.js). Déploiement : 
px vercel deploy --prod. Les variables d'environnement ci-dessous sont à définir dans le projet Vercel. Durée max d'une fonction : 60 s (ercel.json).

4. **Base** : rien à faire sur l'hébergeur — les tables sont déjà sur Supabase (`npm run db:migrate` uniquement pour appliquer de nouvelles migrations).
5. **Supabase Auth** : dans le dashboard → *Authentication → URL Configuration*, ajouter l'URL publique de l'app dans **Site URL** et **Redirect URLs** (utile pour les liens de confirmation d'email).

> ⚠️ Le projet Supabase est configuré avec **confirmation d'email activée** (réglage par défaut) : un nouvel élève doit cliquer sur le lien reçu par email avant de pouvoir se connecter. Pour une inscription instantanée (sans email), désactiver *Confirm email* dans *Authentication → Sign In / Providers → Email*.

### Passage à l'échelle

- Supabase (PostgreSQL managé) encaisse sans souci des milliers d'élèves ; la logique reste dans Express, facile à passer en serverless (Vercel) si besoin.
- Ajouter un reverse proxy (Nginx/Caddy) + HTTPS sur un VPS, ou utiliser le HTTPS fourni par la plateforme.