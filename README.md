# Nestly

Application web de gestion de budget pour un foyer : comptes, transactions, budgets, objectifs, dettes, règles récurrentes, catégorisation automatique et rapports. Un foyer peut avoir plusieurs membres avec des rôles (Administrateur, Membre, Lecture seule).

**Stack :** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Prisma 7 · PostgreSQL 16

## Prérequis

- [Node.js](https://nodejs.org) 20 ou plus récent (avec npm)
- [Docker](https://www.docker.com) (pour lancer PostgreSQL en local) — ou une base PostgreSQL déjà disponible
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
| `DATABASE_URL` | URL de connexion Prisma. Doit reprendre les identifiants ci-dessus (port local `5433`) |
| `AUTH_SECRET` | Secret de signature des sessions. Générez-en un : `openssl rand -base64 32` |
| `APP_URL` | URL publique de l'application (`http://localhost:3000` en local) |
| `CRON_SECRET` | Facultatif : protège le déclencheur planifié `POST /api/cron/recurring` |

> Changez `change-me` dans `POSTGRES_PASSWORD` **et** dans `DATABASE_URL` avant le premier lancement de la base. Ne commitez jamais `.env`.

## Lancer le projet

```bash
# 4. Démarrer PostgreSQL (conteneur « nestly-db », port 5433)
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
| `npm run db:migrate` | Applique les migrations Prisma |
| `npm run db:seed` | Charge les données de démo (refusé en production) |
| `npm run db:studio` | Interface Prisma Studio pour parcourir la base |

## Dépannage

- **Erreur de connexion à la base** : vérifiez que le conteneur tourne (`docker compose ps`) et que `DATABASE_URL` correspond aux identifiants et au port `5433`.
- **Client Prisma introuvable** : relancez `npm install` (ou `npx prisma generate`).
- **Changement de mot de passe PostgreSQL sans effet** : le mot de passe est fixé à la première création du volume. Réinitialisez avec `docker compose down -v` (⚠️ supprime les données), puis `docker compose up -d`.
- **Port 3000 ou 5433 déjà utilisé** : arrêtez le service concerné ou modifiez le port.

## Documentation

- [docs/FONCTIONNALITES.md](docs/FONCTIONNALITES.md) : catalogue des fonctionnalités (réalisées et envisagées)
- [docs/PLAN.md](docs/PLAN.md) : plan du projet
