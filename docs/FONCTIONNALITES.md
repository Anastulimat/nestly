# Nestly — Catalogue des fonctionnalités

Toutes les fonctionnalités de l'application, déjà réalisées et possibles, regroupées par thème.

**Légende :** ✅ fait · 🔜 recommandé (prochain candidat) · 💡 idée à étudier · ⬜ à faire (plan)

Priorité indicative : ⭐ forte valeur au quotidien · ⭐⭐ confort · ⭐⭐⭐ avancé / à long terme.

---

## 1. Compte, foyer et accès

- ✅ Inscription, connexion, déconnexion (sessions sécurisées, mots de passe hachés)
- ✅ Foyer partagé avec plusieurs membres ; rôles Administrateur, Membre, Lecture seule
- ✅ Invitation d'un membre par lien
- ✅ Plusieurs foyers par utilisateur et bascule entre eux
- ✅ Thème clair / sombre, largeur de page réglable
- 💡 ⭐ Récupération de mot de passe par e-mail
- 💡 ⭐ Authentification à deux facteurs (application d'authentification)
- 💡 ⭐⭐ Liste des appareils connectés et déconnexion à distance
- 💡 ⭐⭐ Journal d'activité du foyer (qui a ajouté, modifié, supprimé quoi)
- 💡 ⭐⭐ Profil : photo, langue, format de date, premier jour de la semaine
- 💡 ⭐⭐ Suppression du compte et export de toutes ses données (RGPD)
- 💡 ⭐⭐⭐ Connexion via un fournisseur externe (Google, Apple)

## 2. Comptes

- ✅ Comptes courant, épargne, espèces, carte de crédit, investissement
- ✅ Comptes communs ou privés (un compte privé n'est visible que de son propriétaire)
- ✅ Solde calculé : solde initial + revenus − dépenses ± virements
- ✅ Virements entre comptes, archivage d'un compte
- ✅ Vue d'ensemble : solde total, disponible, épargne, répartition en pourcentage
- ✅ Couleur de compte personnalisable
- 💡 ⭐ Rapprochement bancaire : pointer les transactions confirmées sur le relevé
- 💡 ⭐⭐ Solde minimum par compte avec alerte de découvert
- 💡 ⭐⭐ Plusieurs devises et conversion automatique
- 💡 ⭐⭐ Historique d'évolution du solde par compte
- 💡 ⭐⭐⭐ Synchronisation bancaire automatique (agrégateur type Open Banking)
- 💡 ⭐⭐⭐ Valorisation des placements (actions, ETF, crypto) avec cours actualisés

## 3. Transactions

- ✅ Dépenses, revenus et virements, avec catégorie, étiquettes et note
- ✅ Recherche texte, filtres (compte, catégorie, membre, étiquette, période, type)
- ✅ Filtres actifs sous forme d'étiquettes, réinitialisation
- ✅ Import CSV avec détection des colonnes, du séparateur et de l'encodage, et détection des doublons
- ✅ Export CSV avec les mêmes filtres que l'écran
- ✅ Sélecteur de date au style de l'application
- ✅ Règles de catégorisation automatique (« description contient _Carrefour_ → Courses »), gérées dans Réglages → Catégories
  - ✅ Appliquées à la saisie (suggestion en direct dans le formulaire, remplaçable à la main) et à l'import CSV (quand la catégorie du fichier est inconnue)
  - ✅ Bouton « Appliquer aux transactions sans catégorie » pour classer l'existant
  - ✅ Casse, accents et ponctuation ignorés ; mots entiers uniquement ; la règle la plus précise l'emporte ; une règle respecte le type (dépense / revenu)
  - 💡 ⭐⭐ Créer une règle depuis une transaction (« toujours classer ce marchand ici »)
  - 💡 ⭐⭐ Règles avancées : montant, compte, « commence par », expression régulière
  - ✅ Ajout en une phrase (« Quand la description contient … → catégorie … »), modification, suppression, filtre
  - ✅ Zone de test : tapez une description et voyez la catégorie qui serait choisie
  - ✅ Suggestions « À classer » : descriptions fréquentes encore sans catégorie, un clic pour en faire une règle
  - 💡 ⭐⭐ Changer manuellement l'ordre de priorité des règles
- 🔜 ⭐ Bouton « Rendre récurrente » sur une transaction existante
- 💡 ⭐⭐ Vue « Graphiques » sur la page Transactions : bascule Liste / Graphiques (liste par défaut) appliquant les mêmes filtres à tout le jeu filtré, pas seulement à la page affichée
  - Évolution dans le temps (revenus, dépenses, solde par jour ou par mois selon la période)
  - Répartition par catégorie (anneau) cliquable pour filtrer le tableau sur la catégorie
  - Top des dépenses ou répartition par membre
  - Infobulles au survol, comme sur le tableau de bord ; éviter de dupliquer les graphiques déjà présents dans le tableau de bord et les rapports
- 💡 ⭐ Regroupement par jour avec sous-total (« Aujourd'hui », « Hier »)
- 💡 ⭐ Transactions fractionnées (un ticket réparti sur plusieurs catégories)
- 💡 ⭐ Pièces jointes : photo de ticket ou de facture
- 💡 ⭐⭐ Actions groupées : changer la catégorie, supprimer ou étiqueter plusieurs lignes
- 💡 ⭐⭐ Duplication d'une transaction
- 💡 ⭐⭐ Suggestion de catégorie d'après l'historique de la description (apprentissage, sans règle à écrire)
- 💡 ⭐⭐ Détection de doublons à la saisie manuelle
- 💡 ⭐⭐ Transactions « en attente » (prévues, non encore débitées)
- 💡 ⭐⭐ Marchands : fusion des variantes d'un même nom (« CARREFOUR 0452 » → Carrefour)
- 💡 ⭐⭐ Annuler la dernière action (suppression, modification)
- 💡 ⭐⭐⭐ Lecture automatique d'un ticket par photo (reconnaissance de texte)
- 💡 ⭐⭐⭐ Import de formats bancaires (OFX, QIF, CAMT) en plus du CSV

## 4. Catégories et étiquettes

- ✅ Catégories de dépenses et de revenus, avec icône et couleur
- ✅ Catégories par défaut créées avec le foyer
- ✅ Palette de couleurs et sélecteur d'icônes communs à toute l'application
- 💡 ⭐⭐ Sous-catégories (Transport → Carburant, Entretien, Assurance)
- 💡 ⭐⭐ Réorganisation par glisser-déposer
- 💡 ⭐⭐ Fusion de deux catégories
- 💡 ⭐⭐ Gestion centralisée des étiquettes (renommer, fusionner, supprimer)
- 💡 ⭐⭐ Archivage d'une catégorie sans perdre l'historique

## 5. Budgets

- ✅ Plafond mensuel par catégorie, avec report du reliquat d'un mois sur l'autre
- ✅ Copie des budgets du mois précédent
- ✅ Jauge globale, rythme du mois, répartition des plafonds
- ✅ État par catégorie (dans les clous, bientôt atteint, dépassé), trié par urgence
- ✅ Dépenses hors budget signalées
- 💡 ⭐ Budget global du mois en plus des catégories
- 💡 ⭐ Budgets annuels ou trimestriels (assurances, vacances)
- 💡 ⭐⭐ Méthode d'enveloppes : répartir chaque revenu en enveloppes
- 💡 ⭐⭐ Budget en pourcentage du revenu (règle 50/30/20)
- 💡 ⭐⭐ Suggestion de plafond d'après la moyenne des 3 à 6 derniers mois
- 💡 ⭐⭐ Budgets par membre du foyer
- 💡 ⭐⭐ Comparaison budget prévu / dépensé sur plusieurs mois (graphique)

## 6. Objectifs d'épargne

- ✅ Objectif avec montant cible, échéance, icône, couleur et compte associé
- ✅ Versements et retraits, historique des mouvements
- ✅ Projection de la date d'atteinte et versement mensuel nécessaire
- ✅ État (dans les temps, en retard, atteint), repères 25 / 50 / 75 %
- ✅ Vue d'ensemble : jauge globale, répartition de l'épargne
- 💡 ⭐ Versement automatique mensuel vers un objectif
- 💡 ⭐⭐ Objectif lié à une catégorie (la part non dépensée alimente l'objectif)
- 💡 ⭐⭐ Priorisation des objectifs et répartition d'un montant entre eux
- 💡 ⭐⭐ Célébration à l'atteinte d'un objectif
- 💡 ⭐⭐ Objectifs partagés avec contribution par membre
- 💡 ⭐⭐⭐ Simulation avec intérêts (livret, placement)
- 💡 ⭐⭐ Page « Épargne » dédiée, à créer seulement si elle apporte du contenu absent des objectifs, des comptes et du tableau de bord (sinon doublon dans le menu)
  - Étape 1 : section « Vue d'ensemble » sur la page Objectifs (taux d'épargne mensuel et tendance, évolution du solde épargne)
  - Étape 2, quand ces blocs prennent de la place : page « Épargne » avec les objectifs en onglet ou sous-section
  - Contenu visé : taux d'épargne dans le temps, évolution du solde de chaque compte épargne, fonds d'urgence (mois de dépenses couverts), versement automatique vers un objectif, simulation avec intérêts (voir les idées correspondantes dans les sections Comptes, Planification et Tableau de bord)

## 7. Dettes et crédits

- ✅ Crédit avec taux, durée, mensualité calculée et tableau d'amortissement
- ✅ Remboursements avec répartition capital / intérêts, remboursements anticipés
- ✅ Création d'une dépense liée au remboursement
- ✅ Patrimoine net (soldes − dettes)
- 💡 ⭐ Alerte avant chaque échéance de remboursement
- 💡 ⭐⭐ Simulation d'un remboursement anticipé (économie d'intérêts, durée gagnée)
- 💡 ⭐⭐ Stratégies de désendettement (boule de neige, avalanche)
- 💡 ⭐⭐ Taux variable : historique des changements de taux
- 💡 ⭐⭐ Dettes entre personnes (argent prêté ou emprunté)
- 💡 ⭐⭐⭐ Comparaison de rachat ou renégociation de crédit

## 8. Transactions récurrentes

- ✅ Règles quotidiennes, hebdomadaires, mensuelles, annuelles, avec date de fin
- ✅ Génération automatique des échéances, avec rattrapage des échéances manquées
- ✅ Point d'accès sécurisé pour un planificateur externe
- 💡 ⭐ Liste des prochaines échéances sur 30 / 90 jours
- 💡 ⭐ Rappel avant échéance
- 💡 ⭐⭐ Montant variable (facture d'énergie : estimation puis ajustement)
- 💡 ⭐⭐ Suspension temporaire d'une règle
- 💡 ⭐⭐ Détection automatique d'abonnements dans l'historique
- 💡 ⭐⭐ Vue « abonnements » : coût mensuel et annuel total, augmentations de prix
- 💡 ⭐⭐ Échéances « le dernier jour ouvré du mois »

## 9. Tableau de bord et rapports

- ✅ Tableau de bord organisé du plus important au détail : solde total, puis comptes courants et épargne côte à côte (montant, variation du mois, courbe sur 12 mois) et patrimoine net, résultat du mois (revenus − dépenses, part épargnée), « À retenir » (budgets à surveiller, évolution des dépenses, prochaine échéance), graphiques, puis activité et suivi
- ✅ Graphiques : revenus contre dépenses sur 6 mois, anneau des dépenses par catégorie avec total au centre, mini-courbe du solde
- ✅ Bouton « Nouvelle transaction » directement depuis le tableau de bord
- ✅ Rapports par période, export PDF
- ✅ Graphiques lisibles en clair et en sombre
- 🔜 ⭐ Comparaison de deux périodes (mois contre mois précédent, contre l'an dernier) avec écarts par catégorie
- 🔜 ⭐ Prévisionnel : solde attendu en fin de mois
- 💡 ⭐ Export Excel des rapports
- 💡 ⭐⭐ Tableau de bord personnalisable (choisir et ordonner les blocs)
- 💡 ⭐⭐ Choix du mois affiché sur le tableau de bord (précédent, personnalisé)
- 💡 ⭐⭐ Taux d'épargne mensuel et sa tendance
- 💡 ⭐⭐ Bilan annuel (récapitulatif de l'année, imprimable)
- 💡 ⭐⭐ Plus grosses dépenses et marchands les plus fréquents
- 💡 ⭐⭐ Rapport par membre, par étiquette, par compte
- 💡 ⭐⭐ Aide à la déclaration d'impôts (dons, frais déductibles, étiquette dédiée)
- 💡 ⭐⭐ Envoi automatique d'un résumé mensuel par e-mail
- 💡 ⭐⭐⭐ Scénarios « et si » (que se passe-t-il si je réduis X de 10 %)

## 10. Alertes et notifications

- ✅ Notifications de confirmation et d'erreur dans l'application, avec explication et bouton Fermer
- 🔜 ⭐ Centre de notifications (cloche) : budget à 80 % et 100 %, échéance proche, objectif en retard
- 💡 ⭐ Notifications par e-mail
- 💡 ⭐⭐ Alerte de dépense inhabituelle (montant très supérieur à la moyenne de la catégorie)
- 💡 ⭐⭐ Alerte de solde bas
- 💡 ⭐⭐ Résumé hebdomadaire
- 💡 ⭐⭐ Préférences : choisir quelles alertes recevoir et par quel canal
- 💡 ⭐⭐⭐ Notifications push sur mobile

## 11. Vie de famille et partage

- ✅ Comptes communs et privés, rôles par membre
- 💡 ⭐ Dépenses partagées : qui a payé quoi, qui doit combien à qui, remboursements entre membres
- 💡 ⭐⭐ Compte « enfant » avec argent de poche et tâches rémunérées
- 💡 ⭐⭐ Commentaires sur une transaction (« c'est le cadeau de mamie »)
- 💡 ⭐⭐ Listes de courses et notes partagées
- 💡 ⭐⭐ Demandes de validation pour les dépenses importantes
- 💡 ⭐⭐⭐ Mode « vacances » : budget et dépenses d'un voyage, partagés avec des invités

## 12. Planification et patrimoine

- 💡 ⭐⭐ Calendrier financier : échéances, salaires et remboursements sur une vue mensuelle
- 💡 ⭐⭐ Évolution du patrimoine net dans le temps (graphique)
- 💡 ⭐⭐ Biens (maison, voiture) avec valeur estimée et amortissement
- 💡 ⭐⭐ Fonds d'urgence : objectif de mois de dépenses couverts
- 💡 ⭐⭐⭐ Simulation de retraite et d'indépendance financière
- 💡 ⭐⭐⭐ Simulation d'un achat immobilier (apport, mensualités, capacité d'emprunt)
- 💡 ⭐⭐⭐ Suivi des assurances et contrats avec dates de renouvellement

## 13. Données, import et intégrations

- ✅ Import et export CSV, export PDF des rapports
- 💡 ⭐ Sauvegarde et restauration complète depuis l'application
- 💡 ⭐⭐ Export complet des données (JSON) et import depuis un autre outil (Excel, autres applications de budget)
- 💡 ⭐⭐ Modèles d'import mémorisés par banque
- 💡 ⭐⭐ API personnelle et webhooks
- 💡 ⭐⭐⭐ Sauvegarde automatique vers un stockage externe
- 💡 ⭐⭐⭐ Intégration avec un agenda (échéances)

## 14. Expérience et interface

- ✅ Interface responsive, thème clair / sombre, menu repliable
- ✅ Sélecteurs de date, de couleur et d'icône cohérents partout
- 💡 ⭐ Vérification complète sur mobile des nouvelles pages
- 💡 ⭐ Saisie rapide : bouton flottant « + » et raccourcis clavier
- 💡 ⭐⭐ Recherche globale (transactions, comptes, catégories) avec raccourci clavier
- 💡 ⭐⭐ Application installable (PWA) avec usage hors ligne partiel
- 💡 ⭐⭐ Visite guidée à la première connexion et données d'exemple
- 💡 ⭐⭐ Écrans de chargement (squelettes) et états vides plus engageants
- 💡 ⭐⭐ Interface en plusieurs langues
- 💡 ⭐⭐ Mode confidentiel : masquer les montants en un clic
- 💡 ⭐⭐⭐ Widgets pour l'écran d'accueil du téléphone

## 15. Qualité et livraison (étape 12 du plan)

- ✅ Tests unitaires (Vitest) : amortissement, récurrences, objectifs, règles de catégorisation, import CSV, périodes, schémas de validation
  - ⬜ Tests des requêtes (rapports, budgets, soldes) sur une base de test
- ⬜ Tests de bout en bout des parcours principaux (Playwright)
- ⬜ Audit de sécurité : en-têtes de protection (CSP), droits par rôle, confidentialité des comptes privés
- ⬜ Accessibilité : clavier, contrastes, lecteurs d'écran
- ✅ README : installation, lancement, tests et déploiement
- ⬜ Script de sauvegarde de la base (`pg_dump`)
- ✅ Intégration continue (typage, lint, tests et build à chaque modification, GitHub Actions)
- 💡 ⭐⭐ Suivi des erreurs en production
- ✅ Déploiement gratuit : Render (service web) + Neon (PostgreSQL), voir `render.yaml` et le README
  - ✅ Déclencheur quotidien des récurrences via GitHub Actions (Render n'a pas de tâches planifiées gratuites)

---

## Ordre de réalisation suggéré

1. **Gain de temps immédiat :** ~~catégorisation automatique~~ (fait), bouton « Rendre récurrente », regroupement des transactions par jour
2. **Rendre l'application vivante :** centre de notifications, alertes e-mail, prévisionnel de fin de mois
3. **Pilotage :** rapports comparatifs, export Excel, bilan annuel, taux d'épargne
4. **Vie de famille :** dépenses partagées, commentaires, validation des grosses dépenses
5. **Finition :** mobile, saisie rapide, recherche globale, installation en application (PWA)
6. **Livraison :** étape 12 (tests, sécurité, accessibilité, README, sauvegarde), à faire une fois l'ensemble des fonctionnalités retenues terminé
