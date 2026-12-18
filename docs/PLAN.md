# Nestly — Plan d'action

Application Next.js de suivi du budget, des dépenses, des comptes et de la situation financière de la famille.

**Stack :** Next.js 16 (App Router, TypeScript) · Tailwind 4 · shadcn/ui · PostgreSQL 16 (Docker) · Prisma 7.10.1 · sessions JWT (`jose`) + argon2 · Zod

**Légende :** ✅ fait · ⬜ à faire

## Avancement

| #   | Étape                       | Statut |
| --- | --------------------------- | ------ |
| 1   | Fondations                  | ✅     |
| 2   | Base de données (Prisma)    | ✅     |
| 3   | Authentification et foyer   | ✅     |
| 4   | Layout de l'application     | ✅     |
| 5   | Comptes                     | ✅     |
| 6   | Transactions                | ✅     |
| 7   | Budgets                     | ✅     |
| 8   | Objectifs d'épargne         | ✅     |
| 9   | Dettes et crédits           | ✅     |
| 10  | Transactions récurrentes    | ⬜     |
| 11  | Tableau de bord et rapports | ⬜     |
| 12  | Qualité et livraison        | ⬜     |

Ordre prévu : 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8, 9, 10 → 11 → 12.
Démo visible après les étapes 4 (faite), 6 (faite) et 11.

---

## 1. Fondations ✅

- ✅ 1.1 Vérifier Node, Docker, initialiser Next.js (npm, pnpm absent)
- ✅ 1.2 Tailwind + shadcn/ui, thème clair/sombre
- ✅ 1.3 `docker-compose.yml` Postgres (volume, healthcheck, port 127.0.0.1:5433) + `.env` / `.env.example`
- ✅ 1.4 Prettier, ESLint, structure des dossiers

## 2. Base de données (Prisma) ✅

- ✅ 2.1 Modèles : User, Household, Membership, Invitation, Account, Category, Transaction, Budget, SavingsGoal, GoalContribution, Debt, DebtPayment, RecurringRule
- ✅ 2.2 Migrations, index, contraintes (montants en `Decimal(14,2)`)
- ✅ 2.3 Seed : catégories par défaut + données de démo (`demo@nestly.local`, dev uniquement)

## 3. Authentification et foyer ✅

- ✅ 3.1 Inscription / connexion (verrouillage après 5 échecs, messages génériques, anti open-redirect)
- ✅ 3.2 Création de foyer, invitations par lien (jeton haché, 7 jours, usage unique, lié à un e-mail)
- ✅ 3.3 Rôles Admin / Membre / Enfant, `proxy.ts`, gardes serveur (`requireMembership`)
- ✅ 3.4 Profil : nom, changement de mot de passe (révocation des autres sessions)
- ✅ En-têtes de sécurité (nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy, HSTS en prod)
- ⬜ Envoi des invitations par e-mail (optionnel, nécessite un SMTP)

## 4. Layout de l'application ✅

- ✅ 4.1 Barre latérale (réductible, état mémorisé), en-tête avec titre de page, sélecteur de foyer (si plusieurs), menu utilisateur, bascule clair / sombre / système
- ✅ 4.2 Responsive : menu en tiroir sur mobile, contenu centré (max 6xl)
- ✅ 4.3 États vides (`EmptyState`), squelettes de chargement (`loading.tsx`), toasts (sonner), `PageHeader`
- ✅ Thème teal / émeraude (clair et sombre), police Geist, rayon 0.75rem
- ✅ Pages provisoires « Bientôt disponible » pour : /accounts, /transactions, /budgets, /goals, /recurring, /debts, /reports
- ✅ Playwright installé (captures et futurs tests e2e)

## 5. Comptes ✅

- ✅ 5.1 CRUD : courant, épargne, espèces, carte de crédit, investissement (création, modification, archivage, suppression si aucune transaction)
- ✅ 5.2 Comptes communs ou privés ; solde calculé = solde initial + revenus − dépenses ± virements (`features/accounts/queries.ts`)
- ✅ 5.3 Virements entre comptes (transaction de type TRANSFER, comptes distincts et visibles)
- ✅ Page liste (cartes de synthèse : total, disponible, épargne) et page détail (20 dernières opérations)
- Règles : un compte privé n'est visible que de son propriétaire (404 pour les autres, même un admin) ; modification par le propriétaire ou un admin (compte commun) ; seul le propriétaire change la visibilité ; l'enfant est en lecture seule
- Utilitaires : `lib/money.ts` (`formatMoney`, `moneyInput` accepte « 12,50 »), `components/native-select.tsx`

## 6. Transactions ✅

- ✅ 6.1 Liste : recherche (description et note), filtres (type, compte, catégorie, membre, étiquette, dates), tri (date, montant), pagination (20 par page), totaux de la sélection. Les filtres sont dans l'URL (partageables), les paramètres invalides sont ignorés
- ✅ 6.2 Ajout / modification / suppression (dépense ou revenu), étiquettes normalisées (minuscules, dédoublonnées, 10 max). Les virements s'affichent mais se suppriment seulement
- ✅ 6.3 Catégories personnalisables (`/settings/categories`) : icône, couleur, unicité insensible à la casse, type non modifiable, suppression → transactions « sans catégorie »
- ⬜ 6.4 Pièces jointes (reçus) : non réalisé (optionnel)
- Règles : une transaction n'est visible que si l'un de ses comptes est visible (comptes privés exclus) ; écriture réservée à Membre et Admin ; la catégorie doit appartenir au foyer et correspondre au type
- `components/action-form.tsx` : **à utiliser pour tout formulaire lié à `useActionState`**. React 19 réinitialise les formulaires `action={fn}` après chaque envoi, ce qui effaçait la saisie en cas d'erreur de validation

## 7. Budgets ✅

- ✅ 7.1 Budgets mensuels par catégorie de dépense (`/budgets?month=YYYY-MM`, navigation mois par mois) : création, modification, suppression, « Reprendre le mois précédent », « Définir un budget » depuis les dépenses hors budget
- ✅ 7.2 Barres de progression (vert, orange dès 80 %, rouge au-delà de 100 %), bandeau d'alerte (dépassé / bientôt atteint), cartes total / dépensé / restant
- ✅ 7.3 Report : si activé, le reste **positif** du mois précédent s'ajoute au budget (chaîne sur 12 mois max, rompue par un mois sans budget ; un dépassement n'est pas reporté)
- Règles : écriture réservée à Membre et Admin ; la catégorie doit être une catégorie de dépense du foyer ; un seul budget par catégorie et par mois (upsert). Les dépenses comptées sont celles des comptes **visibles** par l'utilisateur (un compte privé n'influence pas les chiffres des autres)
- Code : `features/budgets/` (`month.ts` helpers de mois UTC, `queries.ts` calcul dépenses + reports, `actions.ts`)

## 8. Objectifs d'épargne ✅

- ✅ 8.1 Objectifs (`/goals`) : nom, montant cible, échéance facultative, icône et couleur, compte d'épargne associé (informatif) ; création, modification, suppression
- ✅ 8.2 Versements et retraits (date, note), barre de progression, historique des 5 derniers mouvements (suppression possible) ; `isCompleted` suit toujours le cumul des mouvements (badge « Atteint », se rouvre si on retire de l'argent)
- ✅ 8.3 Projection (`features/goals/projection.ts`, fonctions pures) : rythme moyen = épargne nette / mois écoulés depuis le premier mouvement (1 mois minimum), date d'atteinte estimée, « dans les temps » ou « en retard » face à l'échéance, versement mensuel nécessaire pour la tenir
- Règles : écriture réservée à Membre et Admin ; un retrait ne peut pas dépasser l'épargne ; seuls les comptes **communs** peuvent être associés (un compte privé ne doit pas fuiter vers le foyer) ; les versements ne créent **pas** de transaction sur les comptes (suivi indépendant)
- `components/icon-color-picker.tsx` : sélecteur d'icône et de couleur réutilisable (la page Catégories a encore sa propre copie)

## 9. Dettes et crédits ✅

- ✅ 9.1 Fiche de prêt (`/debts`) : nom, type, prêteur, capital, taux annuel, durée, date de début, mensualité (calculée si laissée vide, refusée si elle ne couvre pas les intérêts du premier mois) ; création, modification, suppression
- ✅ 9.2 Détail (`/debts/[id]`) : échéancier complet (`features/debts/amortization.ts`, fonctions pures), remboursements enregistrés avec répartition capital / intérêts, alerte « N échéances passées sans remboursement enregistré ». Un remboursement peut débiter un compte : une dépense « Remboursement … » est alors créée dans les transactions et liée (supprimer le remboursement supprime la dépense)
- ✅ 9.3 Patrimoine net = soldes des comptes actifs visibles − capital restant dû (`getNetWorth` dans `features/debts/queries.ts`, prêt pour le tableau de bord de l'étape 11)
- Règles : écriture réservée à Membre et Admin ; plafond d'un remboursement = capital restant + intérêts du mois (solde de tout compte) ; intérêts d'un paiement = capital restant × taux annuel / 12, le reste amortit le capital ; la répartition de **tous** les remboursements est recalculée dans l'ordre chronologique après chaque ajout, suppression ou modification du prêt ; une échéance est « payée » quand le capital remboursé couvre le capital cumulé prévu (gère remboursements anticipés et mensualités irrégulières) ; crédit « soldé » automatiquement quand le capital restant est nul
- Limites : intérêts calculés au taux mensuel fixe (pas de prorata des jours) ; assurance et frais de dossier non gérés ; les objectifs d'épargne ne sont pas comptés dans le patrimoine

## 10. Transactions récurrentes ✅
- ✅ 10.1 Règles (`/recurring`) : dépense, revenu ou virement ; fréquence (jour, semaine, 2 semaines, mois, trimestre, an) ; première échéance et fin facultative ; compte, catégorie ou compte destination ; création, modification, pause / reprise, suppression (les transactions déjà générées sont conservées). Migration `recurring_rule_created_by` : la règle mémorise son auteur, qui devient l'auteur des transactions générées
- ✅ 10.2 Génération automatique (`server/recurring.ts`) : crée les transactions échues (`nextRunDate` ≤ aujourd'hui), **rattrapage compris** si personne ne s'est connecté pendant des semaines. Idempotente et sûre en concurrence (contrainte unique règle + date avec `skipDuplicates`, avance de `nextRunDate` conditionnelle). Déclenchée (1) à la première requête authentifiée de chaque foyer, via `requireMembership` : les soldes sont donc justes sur toutes les pages ; (2) par `POST /api/cron/recurring` pour un planificateur externe
- ✅ 10.3 Échéances à venir (30 / 60 / 90 jours) avec totaux à recevoir / à payer, et équivalent mensuel des revenus et dépenses récurrents
- Règles : écriture réservée à Membre et Admin ; une règle n'est visible que si **tous** ses comptes le sont ; **pas de rétro-génération** à la création ou à la modification du calendrier (la première échéance est celle du jour ou la suivante) ; une pause n'est pas rattrapée à la reprise ; une règle dont le compte est archivé est ignorée sans avancer (elle rattrape à la réactivation) ; une règle terminée (date de fin passée) est désactivée automatiquement ; garde-fou de 400 occurrences par règle et par exécution
- Calendrier (`features/recurring/schedule.ts`, fonctions pures) : les occurrences mensuelles sont recalculées depuis la date de début, donc un prélèvement le 31 tombe le 28 février puis de nouveau le 31 mars
- Les transactions générées portent une icône « récurrence » dans la liste des transactions
- Cron : définir `CRON_SECRET` (16 caractères minimum, voir `.env.example`) ; sans secret l'endpoint répond 404. Exemple : `curl -X POST -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/recurring`

## 11. Tableau de bord et rapports ✅
- ✅ 11.1 Tableau de bord (`/dashboard`) : solde total, revenus et dépenses du mois (avec variation vs mois précédent), patrimoine net ; budgets à surveiller, prochaines échéances récurrentes, dernières transactions
- ✅ 11.2 Graphiques : revenus vs dépenses (barres), dépenses par catégorie, évolution du solde sur 12 mois. **SVG maison rendus côté serveur** (`components/charts.tsx`) : aucune dépendance ni JavaScript client, thème clair / sombre, infobulles natives, alternative textuelle (tableau masqué). Largeur du `viewBox` à régler selon l'usage (`width`) pour garder des textes lisibles
- ✅ 11.3 Rapports (`/reports`) : mois ou année, navigation, filtre par membre (celui qui a saisi la transaction), revenus / dépenses / épargne nette / taux d'épargne comparés à la période précédente, dépenses par catégorie, détail mensuel (année), plus grosses dépenses
- ✅ 11.4 Import CSV (`/transactions/import`, Membre et Admin) : assistant en 3 étapes (fichier + compte, colonnes, vérification). UTF-8 ou Windows-1252 détecté, séparateur `;` `,` ou tabulation, formats de montants (`1 234,56`, `1.234,56`, `(12,50)`, `12,50-`…) et de dates (`JJ/MM/AAAA`, `AAAA-MM-JJ`…), colonne montant signée ou débit / crédit séparés, option « inverser les signes », catégorie reconnue par son nom. Doublons probables (même compte, jour, sens, montant et libellé) décochés par défaut ; les occurrences sont comptées, donc deux achats identiques légitimes ne sont pas confondus. Tout est revalidé côté serveur ; 3000 lignes et 5 Mo maximum
- ✅ 11.5 Exports : CSV des transactions (`/transactions/export`, mêmes filtres que la page, bouton « Exporter » ; depuis les rapports, bornes de la période) et PDF du rapport (`/reports/pdf`, `lib/pdf.ts` sur **pdf-lib**, nouvelle dépendance). CSV en UTF-8 avec BOM, séparateur `;`, montants signés, **protection contre l'injection de formules** (cellules commençant par `= + - @` préfixées d'une apostrophe, retirée à la réimportation)
- Règles : tous les agrégats ne comptent que les comptes **visibles** de l'utilisateur ; les virements sont exclus des revenus et dépenses ; les exports et le PDF exigent une session (sinon redirection vers la connexion) ; le solde à chaque fin de mois est reconstitué à partir du solde actuel et des flux (virements compris)
- Limites : le PDF n'embarque pas de graphiques (tableaux seulement) ; le filtre « membre » des rapports porte sur l'auteur de la saisie, pas sur le propriétaire du compte ; l'import ne crée pas de catégories (une catégorie inconnue donne « sans catégorie »)
- Code : `features/reports/` (`period.ts`, `queries.ts` SQL brut paramétré, `request.ts`), `features/import/` (`mapping.ts` pur, `duplicates.ts`, `actions.ts`), `lib/csv.ts` (pur)

## 12. Qualité et livraison ⬜

- ⬜ 12.1 Tests unitaires (calculs financiers)
- ⬜ 12.2 Audit sécurité (dont CSP) et accessibilité
- ⬜ 12.3 README (installation, lancement), script de sauvegarde `pg_dump`

---

## Décisions techniques

- **Prisma 7.10.1** (stable) plutôt que la 8.0 RC. Client généré dans `src/generated/prisma` (ignoré par git), connexion via `@prisma/adapter-pg`.
- **Sessions maison** (`jose` + argon2) plutôt qu'Auth.js, encore en bêta. `sessionVersion` permet de révoquer les sessions.
- **`cacheComponents` désactivé** : l'application est entièrement dynamique et propre à chaque utilisateur.
- **Next 16** : `proxy.ts` remplace `middleware.ts` ; `cookies()` et `searchParams` sont asynchrones.
- **shadcn/ui** repose sur Base UI : utiliser la prop `render` (ex. `render={<Link href="…" />}`) ou `buttonVariants`, jamais `asChild`.
- **Navigation** centralisée dans `src/components/layout/nav-items.ts` ; le foyer actif est stocké dans le cookie `nestly_hh` (revalidé en base à chaque requête).
- **Cloisonnement** : toutes les tables métier portent `householdId`, et chaque requête doit le filtrer.
- **Montants** : `Decimal(14,2)`, toujours positifs sur les transactions (le type donne le sens).

## Lancer le projet

```
docker compose up -d
npm run dev
npm run db:seed   # données de démo (dev uniquement)
```

Compte de démo : `demo@nestly.local` / `Demo-Nestly-2026!`

Scripts : `db:migrate`, `db:seed`, `db:studio`, `lint`, `build`.
