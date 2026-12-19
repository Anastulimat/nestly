# Nestly

Application web de gestion de budget pour un foyer : comptes, transactions, budgets, objectifs, dettes, règles récurrentes, catégorisation automatique et rapports. Un foyer peut avoir plusieurs membres avec des rôles (Administrateur, Membre, Lecture seule).

**Stack :** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Prisma 7 · PostgreSQL 16

## Prérequis

- [Node.js](https://nodejs.org) 20 ou plus récent (avec npm)
- Une base PostgreSQL : un compte gratuit [Neon](https://neon.tech) (recommandé) ou [Docker](https://www.docker.com) pour la lancer en local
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
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Identifiants de la base créée par Docker |
| `DATABASE_URL` | URL de connexion de l'application. Avec Docker : reprend les identifiants ci-dessus (port `5433`). Avec Neon : l'URL « pooled » |
| `DIRECT_URL` | Neon uniquement : URL directe (sans `-pooler`), utilisée pour les migrations. Absente avec Docker |
| `AUTH_SECRET` | Secret de signature des sessions. Générez-en un : `openssl rand -base64 32` |
| `APP_URL` | URL publique de l'application (`http://localhost:3000` en local) |
| `CRON_SECRET` | Facultatif : protège le déclencheur planifié `POST /api/cron/recurring` |

> Changez `change-me` dans `POSTGRES_PASSWORD` **et** dans `DATABASE_URL` avant le premier lancement de la base. Ne commitez jamais `.env`.

## Lancer le projet

```bash
# 4. Démarrer PostgreSQL en local (conteneur « nestly-db », port 5433).
#    Inutile si vous utilisez Neon : renseignez simplement DATABASE_URL et DIRECT_URL dans .env
docker compose up -d

# 5. Appliquer les migrations de la base
npm run db:migrate

# 6. (Facultatif) Charger des données de démonstration
npm run db:seed

# 7. Démarrer le serveur de développement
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

## Déploiement gratuit (Render + Neon)

L'application tourne sur [Render](https://render.com) (offre gratuite) avec une base PostgreSQL [Neon](https://neon.tech) (offre gratuite). Neon plutôt que la base gratuite de Render, qui expire au bout de 30 jours.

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

- **Erreur de connexion à la base** : vérifiez que le conteneur tourne (`docker compose ps`) et que `DATABASE_URL` correspond aux identifiants et au port `5433`.
- **Client Prisma introuvable** : relancez `npm install` (ou `npx prisma generate`).
- **Changement de mot de passe PostgreSQL sans effet** : le mot de passe est fixé à la première création du volume. Réinitialisez avec `docker compose down -v` (⚠️ supprime les données), puis `docker compose up -d`.
- **Erreur de migration sur Neon** : vérifiez que `DIRECT_URL` est bien l'URL **sans** `-pooler`.
- **Port 3000 ou 5433 déjà utilisé** : arrêtez le service concerné ou modifiez le port.

## Documentation

- [docs/FONCTIONNALITES.md](docs/FONCTIONNALITES.md) : catalogue des fonctionnalités (réalisées et envisagées)
- [docs/PLAN.md](docs/PLAN.md) : plan du projet
