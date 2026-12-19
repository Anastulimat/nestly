# Nestly

Application web de gestion de budget pour un foyer : comptes, transactions, budgets, objectifs, dettes, règles récurrentes, catégorisation automatique et rapports. Un foyer peut avoir plusieurs membres avec des rôles (Administrateur, Membre, Lecture seule).

**Stack :** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Prisma 7 · PostgreSQL ([Neon](https://neon.tech))

## Prérequis

- [Node.js](https://nodejs.org) 20 ou plus récent (avec npm)
- Un compte gratuit [Neon](https://neon.tech) (base PostgreSQL managée) et la CLI : `npm i -g neon@latest`
- [Git](https://git-scm.com)

## Installation

```bash
# 1. Récupérer le code
git clone https://github.com/Anastulimat/nestly.git
cd nestly

# 2. Installer les dépendances (génère aussi le client Prisma)
npm install

# 3. Créer le fichier d'environnement
cp .env.example .env        # Windows PowerShell : Copy-Item .env.example .env
```

Ouvrez ensuite `.env` et adaptez les valeurs :

| Variable | Rôle |
| --- | --- |
| `DATABASE_URL` | URL de connexion de l'application : l'URL Neon « pooled » (hôte avec `-pooler`) |
| `DATABASE_URL_UNPOOLED` | URL Neon directe (sans `-pooler`), utilisée pour les migrations (`DIRECT_URL` est aussi accepté) |
| `AUTH_SECRET` | Secret de signature des sessions. Générez-en un : `openssl rand -base64 32` |
| `APP_URL` | URL publique de l'application (`http://localhost:3000` en local) |
| `CRON_SECRET` | Facultatif : protège le déclencheur planifié `POST /api/cron/recurring` |

> Ne commitez jamais `.env`.

### Base de données : branches Neon

Chaque branche Neon est une copie de la base avec ses propres URL. Le projet utilise deux branches :

- `production` : la base réelle, utilisée par l'application déployée.
- `dev` : votre base de développement, à pointer dans le `.env` local.

```bash
neon init                      # lie le dépôt à votre projet Neon (crée neon.ts)
neon checkout dev --create     # crée la branche « dev » à partir de « production »
neon env pull                  # écrit DATABASE_URL et DATABASE_URL_UNPOOLED dans .env
```

Vérifiez ensuite que l'hôte dans `.env` est bien celui de la branche `dev` (la variable `NEON_BRANCH` doit valoir `dev`) : une migration ou un seed lancé en local ne doit jamais toucher `production`. Les branches créées automatiquement expirent après 7 jours (voir `neon.ts`).

## Lancer le projet

```bash
# 4. Appliquer les migrations sur votre branche Neon de développement
npm run db:migrate

# 5. (Facultatif) Charger des données de démonstration
npm run db:seed

# 6. Démarrer le serveur de développement
npm run dev
```

L'application est disponible sur [http://localhost:3000](http://localhost:3000).

Compte de démonstration (créé par `npm run db:seed`) :

- E-mail : `demo@nestly.local`
- Mot de passe : `Demo-Nestly-2026!`

Vous pouvez aussi créer votre propre compte depuis la page d'inscription.

## Scripts disponibles

| Commande | Description |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm run start` | Lance le build de production |
| `npm run lint` | Analyse ESLint |
| `npm run typecheck` | Vérification des types TypeScript |
| `npm test` | Tests unitaires (Vitest) ; `npm run test:watch` pour les relancer à chaque modification |
| `npm run db:migrate` | Crée et applique les migrations Prisma (développement) |
| `npm run db:deploy` | Applique les migrations existantes (production) |
| `npm run db:seed` | Charge les données de démo (refusé en production) |
| `npm run db:studio` | Interface Prisma Studio pour parcourir la base |

## Tests

```bash
npm test
```

Les tests unitaires ([Vitest](https://vitest.dev)) couvrent les calculs et règles qui ne dépendent pas de la base : amortissement des crédits, récurrences, projection des objectifs, règles de catégorisation, analyse des CSV bancaires, périodes de rapport et schémas de validation. Ils sont placés à côté du code (`*.test.ts`). La CI GitHub (`.github/workflows/ci.yml`) lance typage, lint, tests et build à chaque push.

## Déploiement gratuit (Vercel + Neon)

1. Poussez le dépôt sur GitHub, puis *Add New → Project* sur [Vercel](https://vercel.com) et importez-le. Vercel détecte Next.js et utilise le script `vercel-build`, qui applique les migrations (`prisma migrate deploy`) avant le build.
2. Ajoutez les variables d'environnement. Le plus simple : installer l'intégration Neon du projet Vercel, qui renseigne `DATABASE_URL` et `DATABASE_URL_UNPOOLED`. Sinon, saisissez-les à la main.

   | Variable | Production | Preview |
   | --- | --- | --- |
   | `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | branche Neon `production` | branche Neon `dev` (**jamais** `production` : chaque build migre la base) |
   | `AUTH_SECRET` | `openssl rand -base64 32` | un autre secret |
   | `CRON_SECRET` | `openssl rand -base64 32` (16 caractères minimum) | inutile |
   | `APP_URL` | `https://<projet>.vercel.app` | l'URL de production |

3. Les transactions récurrentes sont créées par un cron déclaré dans [vercel.json](vercel.json) (tous les jours à 5 h UTC, région `fra1`). Vercel appelle `GET /api/cron/recurring` avec `Authorization: Bearer <CRON_SECRET>`. Le plan gratuit limite les crons à une exécution par jour.
4. Vérifiez `https://<projet>.vercel.app/api/health` (réponse `{"status":"ok"}`), puis créez votre compte depuis la page d'inscription.

## Alternative : Render + Neon

L'application peut aussi tourner sur [Render](https://render.com) (offre gratuite) avec une base PostgreSQL [Neon](https://neon.tech) (offre gratuite). Neon plutôt que la base gratuite de Render, qui expire au bout de 30 jours.

**1. Créer la base (Neon)**

1. Créez un projet Neon, région *AWS Europe (Frankfurt)* pour rester proche de Render.
2. Dans *Connect*, copiez deux chaînes de connexion : celle avec **pooled connection** activé (`DATABASE_URL`) et celle sans (`DIRECT_URL`).

**2. Créer le service (Render)**

1. *New → Blueprint*, choisissez ce dépôt : Render lit [render.yaml](render.yaml).
2. Renseignez `DATABASE_URL` et `DIRECT_URL` (les valeurs Neon). `AUTH_SECRET` et `CRON_SECRET` sont générés.
3. Après la première création, définissez `APP_URL` avec l'adresse du service (`https://<nom>.onrender.com`), puis redéployez.

Chaque déploiement applique les migrations (`prisma migrate deploy`) avant de construire l'application. Aucune donnée de démonstration n'est chargée en production : créez votre compte depuis la page d'inscription.

**3. Transactions récurrentes**

Render n'a pas de tâches planifiées gratuites. Le workflow [recurring.yml](.github/workflows/recurring.yml) appelle chaque jour le déclencheur. Dans GitHub (*Settings → Secrets and variables → Actions*), créez `APP_URL` et `CRON_SECRET` (même valeur que sur Render). Les échéances sont aussi créées à la première visite de chaque foyer.

**Limites de l'offre gratuite**

- Le service s'endort après 15 minutes sans visite : la première requête suivante prend environ une minute.
- Neon met la base en veille après quelques minutes d'inactivité : le premier accès est un peu plus lent.
- 512 Mo de mémoire sur Render : si le build échoue faute de mémoire, relancez-le ou passez à une offre payante.

## Dépannage

- **Erreur de connexion à la base** : vérifiez `DATABASE_URL` dans `.env` (URL de la branche Neon, avec `?sslmode=require`) et votre connexion internet. Après une période d'inactivité, Neon réveille la base : le premier essai peut échouer ou être lent, réessayez.
- **Client Prisma introuvable** : relancez `npm install` (ou `npx prisma generate`).
- **Erreur de migration sur Neon** : vérifiez que `DATABASE_URL_UNPOOLED` est bien l'URL **sans** `-pooler`.
- **`datasource.url is required` au build Vercel** : aucune URL de base n'est définie pour cet environnement (Production ou Preview) dans *Settings → Environment Variables*.
- **Port 3000 déjà utilisé** : arrêtez le service concerné ou modifiez le port.

## Documentation

- [docs/FONCTIONNALITES.md](docs/FONCTIONNALITES.md) : catalogue des fonctionnalités (réalisées et envisagées)
- [docs/PLAN.md](docs/PLAN.md) : plan du projet
