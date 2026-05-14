# FRONTEND_WEB.md — Documentation Interface Web ATHLO

> Stack : React 18 / Vite / TypeScript+JSX / React Router / TailwindCSS / Axios  
> Design System : Fond noir `#0B0B0F` / `#121212` / `#1E1E1E`, accent orange `#FF6B00`, texte blanc, cards avec border `#2D2D2D`

---

## Design System Global

| Token | Valeur |
|---|---|
| Background principal | `#0B0B0F` / `#121212` |
| Background card | `#1E1E1E` |
| Background card alt | `#2D2D2D` |
| Accent principal | `#FF6B00` (orange) |
| Accent hover | `#FF8C3A` |
| Texte principal | `#FFFFFF` |
| Texte secondaire | `#9CA3AF` (gray-400) |
| Texte muted | `#6B7280` (gray-500) |
| Border card | `#2D2D2D` |
| Border active | `#FF6B00` avec opacité 40-50% |
| Radius card | `rounded-2xl` / `rounded-3xl` |
| Police titres | `font-black italic uppercase tracking-tighter` |
| Police corps | `font-medium` / `font-bold` |

**Composants récurrents :**
- Toast de notification (bas d'écran, slide-up, barre de progression couleur)
- Badge statut (pill coloré, texte xs uppercase)
- Skeleton / Spinner `<Loader2 animate-spin text-[#FF6B00]>`
- État vide : icône centré + titre + sous-titre + CTA optionnel
- État erreur : message lisible + bouton "Réessayer"

---

## Architecture des routes

```
/                          → Home (public)
/login                     → Login
/register                  → Register
/demo                      → DemoDashboard (public)
/reset-password            → ResetPassword
/strava/callback           → StravaCallback
/auth/google/callback      → GoogleCalendarCallback

/onboarding/coach/step2    → CoachStep2
/onboarding/coach/step3    → CoachStep3

/coach/*                   → Espace Coach (MainLayout + Sidebar)
  /coach/dashboard         → Dashboard (liste clients)
  /coach/programmes        → ProgrammeList
  /coach/exercices         → ExerciceManager
  /coach/calendrier        → CoachCalendar
  /coach/analytics         → CoachAnalytics
  /coach/messages          → Messages
  /coach/nutrition         → RecipeManager + MealPlanBuilder
  /coach/boutique          → ProductManager
  /coach/parametres        → CoachSettings

/athlete/*                 → Espace Athlète (AthleteLayout)
  /athlete/dashboard       → AthleteDashboard
  /athlete/programmes      → AthleteProgrammes
  /athlete/calendrier      → AthleteCalendar
  /athlete/stats           → AthleteStats
  /athlete/nutrition       → AthleteNutrition
  /athlete/messages        → Messages
  /athlete/boutique        → AthleteShop
  /athlete/cart            → CartPage
  /athlete/checkout        → Checkout (Stripe)
  /athlete/factures        → AthleteInvoices
  /athlete/parametres      → AthleteSettings

/prospect/*                → Espace Prospect (ProspectLayout)
  /prospect/dashboard      → ProspectDashboard (annuaire coachs)
  /prospect/checkout       → ProspectCheckout (Stripe)
  /prospect/payment/success → ProspectPaymentSuccess
  /prospect/payment/failed  → ProspectPaymentFailed
  /prospect/salles         → ProspectSalles
  /prospect/devis          → ProspectDevis

/invite/checkout           → InviteCheckout (token invitation)
/invite/set-password       → InviteSetPassword

/admin/*                   → AdminLayout
  /admin/login             → AdminLogin
  /admin/dashboard         → AdminDashboard
  /admin/coachs            → AdminCoachList
  /admin/gyms              → AdminGymList
```

---

## Pages — Détail par rôle

---

### PAGES PUBLIQUES

---

#### `/` — Home
**Fonctionnalités :** Landing page marketing  
**Sections :**
- Navbar sticky (logo, liens, boutons Login / Inscription)
- Hero section : titre H1, sous-titre, 2 CTA (Devenir coach, Essayer démo)
- Stats section : 500+ Coachs, 10k+ Athlètes, 98% Satisfaction, 24/7 Support
- Section Features (fonctionnalités clés)
- Footer
**Design :** Fond dark `#0B0B0F`, gradient orange sur titre, blobs lumineux en background, navbar blur

---

#### `/login` — Login
**Fonctionnalités :**
- Formulaire email + mot de passe
- Toggle visibilité mot de passe (icône Eye/EyeOff)
- Bouton "Mot de passe oublié" → ouvre modale ForgotPassword
- Modale ForgotPassword : input email, appel forgot-password, message générique de succès
- Redirection post-login selon rôle (coach / athlete / prospect)
- Affichage erreurs API (400, 401)
**Design :** Fond split : image athlète gauche (hidden mobile), formulaire droite, logo ATHLO, accent orange

---

#### `/register` — Register
**Fonctionnalités :**
- Sélection de rôle : Coach / Prospect (pills cliquables avec icône)
- Formulaire : fullName, email, password (toggle visibility)
- Post-inscription : login auto puis redirection selon rôle
  - Coach → `/onboarding/coach/step2`
  - Prospect → `/prospect/dashboard`
**Design :** Même layout split que Login

---

#### `/reset-password` — ResetPassword
**Fonctionnalités :**
- Reçoit `uid` + `token` en query params
- Formulaire : nouveau mot de passe + confirmation
- Indicateur de force du mot de passe (4 barres : Faible/Moyen/Bon/Robuste)
- Toggle visibilité sur les deux champs
- Appel `POST /api/auth/reset-password/`
**Design :** Page centrée, fond dark, card blanche/sombre avec icône Trophy en succès

---

#### `/demo` — DemoDashboard
**Fonctionnalités :**
- Bandeau "Mode Démo Actif" orange avec lien vers /login
- KPIs : utilisateurs actifs, programmes créés, bibliothèque exercices, nb coachs
- Graphique de progression (Area chart Recharts, données fictives)
- Liste d'exercices publics (bibliothèque)
- Bouton "Voir tout" pour la liste
**Design :** Fond light `bg-slate-50`, sticky header, cards blanches avec shadow

---

### ESPACE COACH

**Layout :** `MainLayout` avec `Sidebar` fixe à gauche + `Header` en haut

**Sidebar contient :** Dashboard, Programmes, Exercices, Calendrier, Analytics, Messages, Nutrition, Boutique, Paramètres  
**Header contient :** Titre de page, `NotificationBell` (badge rouge nb non-lues), avatar

---

#### `/coach/dashboard` — Dashboard Coach
**Fonctionnalités :**
- Liste des clients (fetched depuis `GET /api/clients/`)
- Affichage : nom, email de chaque client
- États loading / error / empty
**Design :** Simple liste, fond blanc/clair (cette page semble être une version basique)

---

#### `/coach/programmes` — ProgrammeList
**Fonctionnalités :**
- Liste de tous les programmes du coach
- Chaque programme affiche : titre, description, athlète assigné, nb séances
- Bouton "Créer un programme" → modale de création (titre, description, sélection athlète)
- Clic sur programme → modale "Détails du programme" avec liste des séances
- Depuis les détails : bouton "Planifier" sur chaque séance → modale de date/heure
- Modale de planification : `jour`, `heure_debut`, `heure_fin` → PATCH `/api/seances/<id>/`
- Modale de succès après planification
- Modale d'erreur si conflit
**Design :** Cards oranges/sombres, modales avec backdrop blur, boutons accent orange

---

#### `/coach/exercices` — ExerciceManager
**Fonctionnalités :**
- Bibliothèque d'exercices du coach
- Barre de recherche (filtre par nom + muscle)
- Bouton "Nouvel Exercice" → modale de création
- Formulaire : nom, description, catégorie (FORCE/CARDIO/SOUPLESSE/ALTERO/GYM), muscle principal, URL vidéo
- Affichage en grille : nom, catégorie, muscle, lien vidéo
**Design :** Fond dark, grille cards, badge catégorie coloré

---

#### `/coach/calendrier` — CoachCalendar
**Fonctionnalités :**
- Calendrier FullCalendar (vues : mois / semaine / jour)
- Séances affichées comme événements colorés (individuelle / collective / indispo / congé)
- Clic sur date vide → modale d'ajout (type : individuelle, collective, indisponibilité, congé)
- Clic sur événement → modale de détail avec onglets (détails / participants)
- Depuis détail : bouton Modifier → modale d'édition, bouton Supprimer → modale de confirmation
- Gestion des participants sur séances collectives : liste + bouton supprimer participant
- Mise à jour statut inscription (CONFIRME / ATTENTE / ABSENT)
- Export calendrier `.ics` : bouton "Exporter" → modale avec URL copiable
- Intégration Google Calendar : bouton statut/connexion/déconnexion
**Design :** FullCalendar avec thème dark custom, modales latérales, couleurs : orange (séances), gris (indispo), rouge (congé)

---

#### `/coach/analytics` — CoachAnalytics
**Fonctionnalités :**
- 3 KPI cards : Athlètes (total), Assiduité (% complétion), Revenus CA (€)
- Graphique Area Chart (Recharts) : séances sur 7 derniers jours
- Tooltip custom au survol
**Design :** Grid 3 colonnes, fond indigo/sombre pour les KPIs, graphique orange

---

#### `/coach/messages` — Messages (Coach)
**Fonctionnalités :**
- Panneau gauche : liste des conversations, barre de recherche
- Panneau droit : messages de la conversation sélectionnée
- Créer conversation : modale (type direct ou groupe, sélection participants, titre si groupe)
- Envoyer message : input + bouton send, support pièces jointes (fichiers, images)
- Emoji picker (12 emojis prédéfinis)
- Panneau info : membres de la conversation, options (renommer, ajouter membres, quitter)
- Badge nombre de messages non-lus sur chaque conversation
- Marquer comme lu à l'ouverture
**Design :** Thème adapté au rôle (coach : fond clair / athlète : fond sombre dark), bulles envoyées orange, bulles reçues card dark

---

#### `/coach/nutrition` — RecipeManager + MealPlanBuilder
**Fonctionnalités :**
- Deux onglets : **Recettes** / **Plans nutritionnels**
- Onglet Recettes :
  - Liste avec filtre catégorie et recherche par nom
  - Formulaire création : nom, type (Petit-déj/Déjeuner/Dîner/Collation/Pre-workout), calories, protéines, glucides, lipides
  - Affichage macros sur chaque card
- Onglet Plans :
  - Liste des plans avec nombre de recettes
  - Clic → détail du plan avec recettes incluses
- Bouton "Créer un plan" → navigue vers `/coach/nutrition/builder`
- Builder de plan (`MealPlanBuilder`) :
  - Formulaire : titre, description, prix
  - Upload image (preview local)
  - Ajout recettes depuis bibliothèque
  - Totaux macros calculés en temps réel
  - Sauvegarde crée également un produit en boutique automatiquement
**Design :** Fond dark, deux colonnes (bibliothèque recettes | plan en cours), cards avec macros

---

#### `/coach/boutique` — ProductManager
**Fonctionnalités :**
- Liste des produits créés par le coach
- Création produit : nom, prix, stock, catégorie, image upload, description
- Catégories : création rapide inline (nom → slug auto)
- Modification et suppression de produit
- Les plans nutritionnels créés apparaissent aussi comme produits
**Design :** Grid produits, modale formulaire, image preview, badge stock

---

#### `/coach/parametres` — CoachSettings
**Fonctionnalités :**
- Formulaire profil : prénom, nom, email, téléphone, spécialité, ville, tags spécialités, offres tarifaires (JSON textarea)
- Sauvegarde PATCH `/api/coach/me/` + sync localStorage
- Bouton "Changer le mot de passe" → modale avec ancien/nouveau/confirmation
- Modale succès après sauvegarde
- Validation : mdp min 8 chars, confirmation matching
**Design :** Sections bien séparées, textarea JSON pour les offres, modale mot de passe avec feedback force

---

### ESPACE ATHLÈTE

**Layout :** `AthleteLayout` — tab bar en bas (mobile-first) + sidebar optionnelle

---

#### `/athlete/dashboard` — AthleteDashboard
**Fonctionnalités :**
- Carte "Session Hero" : prochaine séance (titre, date, heure, statut temps réel)
  - Logique temps réel : `canStart` (heure atteinte), `isMissed` (heure dépassée), `isToday`
  - Bouton "Commencer" → ouvre `WorkoutTrackingModal`
  - Bouton "Ratée" → marque séance comme ratée `POST /api/seances/<id>/ratee/`
- Widget Objectifs du jour (`DailyGoalsWidget`)
- Widget Stats de santé (`HealthStatsWidget`)
- Bouton sync montre connectée (Strava)
- Refresh automatique toutes les 60 secondes
- Modale `WorkoutTrackingModal` : suivi en temps réel d'une séance
  - Liste exercices / séries / reps
  - Chronomètre travail/repos
  - Saisie poids par exercice
  - Écran de victoire final
  - Enregistrement performance `POST /api/athlete/performance/record/`
**Design :** Fond `#121212`, cards dark, accent orange, hero card avec gradient

---

#### `/athlete/programmes` — AthleteProgrammes
**Fonctionnalités :**
- Affiche le dernier programme actif de l'athlète
- Liste des séances du programme avec statut (à venir / terminée)
- Clic séance non-terminée → modale Détails (exercices, séries, reps, repos)
- Clic séance terminée → modale Résumé (données de performance `GET /api/seances/<id>/resume/`)
- État vide si aucun programme assigné
**Design :** Timeline verticale des séances, badges statut, modales avec scroll

---

#### `/athlete/calendrier` — AthleteCalendar
**Fonctionnalités :**
- Vue calendrier mensuelle avec navigation (chevrons)
- Séances du mois colorées par statut
- Clic séance → modale `SeanceDetailsModal` : détails, réservation, annulation
- Toast notification succès/erreur (slide-up, auto-close 3.5s)
- Gestion réservation : `POST /api/inscriptions/reserver/<id>/`
- Gestion annulation : `POST /api/inscriptions/annuler/<id>/`
**Design :** Calendrier custom (pas FullCalendar), fond dark, dots colorés sur les jours, modale détail

---

#### `/athlete/stats` — AthleteStats
**Fonctionnalités :**
- 4 KPI cards : séances cette semaine, volume total, calories brûlées, streak
- Graphique muscu : Area chart progression (données `/api/athlete/stats/`)
- Graphique cardio Strava : Bar chart km/jour sur 7 jours (données `/api/athlete/integrations/activities/`)
- Intégration Strava visible avec indicateur de connexion
**Design :** Grid responsive 4 cols → 2 cols → 1 col, graphiques Recharts avec couleurs orange/indigo

---

#### `/athlete/nutrition` — AthleteNutrition
**Fonctionnalités :**
- Liste des plans nutritionnels achetés (via boutique)
- Clic plan → détail avec liste des recettes : nom, image, calories, macros (protéines, glucides, lipides)
- État vide si aucun plan acheté ("Vos plans achetés en boutique apparaîtront ici")
- Bouton retour vers liste
**Design :** Cards avec icône Utensils, détail avec grid recettes, macros en badges colorés

---

#### `/athlete/messages` — Messages (Athlète)
**Fonctionnalités :** Identiques à Messages Coach (même composant partagé)  
**Différence :** Thème dark forcé (`isAthleteSpace = true`), contacts limités au coach assigné
**Design :** Fond `#121212`, bulles envoyées orange, bulles reçues dark card

---

#### `/athlete/boutique` — AthleteShop
**Fonctionnalités :**
- Header boutique avec icône panier + badge quantité
- Filtre horizontal par catégorie
- Grid produits : image, nom, prix, stock
- Bouton "Ajouter au panier" → toast notification avec preview produit
- Navigation vers `/athlete/cart`
**Design :** Grid 2-3 cols, cards produits avec hover border orange, toast en bas d'écran

---

#### `/athlete/cart` — CartPage
**Fonctionnalités :**
- Liste articles du panier (image, nom, prix, quantité)
- Contrôles quantité : boutons + / - par article
- Bouton suppression totale d'un article
- Récapitulatif : sous-total, frais de livraison, total TTC
- Bouton "Passer commande" → `/athlete/checkout`
- État vide avec CTA vers boutique
**Design :** Card blanche/dark liste articles, récapitulatif sticky à droite (desktop) / bas (mobile)

---

#### `/athlete/checkout` — Checkout (Stripe)
**Fonctionnalités :**
- Formulaire livraison : nom, adresse, ville, code postal, téléphone
- Intégration Stripe Elements (`PaymentElement`)
- Soumission : `POST /api/shop/create-intent/` → récupère `clientSecret` → `confirmPayment` Stripe
- Succès → redirection `/athlete/factures`
**Design :** Layout 2 colonnes (formulaire + récapitulatif commande), Stripe Element intégré

---

#### `/athlete/factures` — AthleteInvoices
**Fonctionnalités :**
- Liste des commandes passées : offre, date, montant TTC, statut
- Badge statut coloré (PAID = vert)
- Bouton téléchargement PDF facture (si `facture.pdf_file` disponible)
- État vide si aucune commande
**Design :** Liste cards horizontales, icône CreditCard orange, download button hover orange

---

#### `/athlete/parametres` — AthleteSettings
**Fonctionnalités :**
- Formulaire profil : prénom, nom, email, poids, taille, âge, genre, niveau activité, poids cible, type entraînement
- Intégrations sportives :
  - Strava : bouton Connecter/Déconnecter, bouton Sync activités
  - Garmin : statut affiché
- Bouton "Changer le mot de passe" → modale
- Modale succès après sauvegarde
**Design :** Sections : Profil / Intégrations / Sécurité, icônes Strava/Garmin, badge connected/disconnected

---

### ESPACE PROSPECT

---

#### `/prospect/dashboard` — ProspectDashboard
**Fonctionnalités :**
- Annuaire public des coachs
- Mode de recherche : par distance (géolocalisation) ou par ville (dropdown)
- Filtres : spécialité (8 options), note minimum (slider 0-5), prix maximum (slider), type offre (abonnement/pack/séance)
- Distance max configurable (slider 0-100 km)
- Résultats triés par distance si géoloc activée
- Cards coach : avatar/photo, nom, spécialité, ville, note moyenne, tags, offres tarifaires, bouton "Voir / Choisir"
- Clic coach → modale détail avec offres → redirection vers checkout
**Design :** Fond dark, filtres en sidebar gauche, grid coaches, distance badge, étoiles note

---

#### `/prospect/checkout` — ProspectCheckout
**Fonctionnalités :**
- Récapitulatif de l'offre choisie (coach, type, prix)
- Formulaire : email, téléphone, nom, adresse livraison
- Intégration Stripe Elements
- Succès → `/prospect/payment/success?token=...`
**Design :** Layout identique à Checkout athlète, couleurs adapt prospect

---

#### `/prospect/payment/success` — ProspectPaymentSuccess
**Fonctionnalités :**
- Affiche récapitulatif paiement validé
- Modale de complétion profil (prenom, nom, tél, age, taille, poids, genre, niveau activité, objectifs, pathologies)
- Submit → `POST /api/prospects/checkout/activate-athlete/` → activation compte athlète
- Redirection vers login
**Design :** Icône CheckCircle verte, card récap, modale profil avec formulaire complet

---

#### `/prospect/payment/failed` — ProspectPaymentFailed
**Fonctionnalités :**
- Affiche l'erreur de paiement
- Récapitulatif de l'offre tentée
- Bouton "Réessayer" → redirige vers checkout avec données pré-remplies
**Design :** Icône rouge, card récap tentative, CTA retour dashboard

---

#### `/prospect/salles` — ProspectSalles
**Fonctionnalités :**
- Géolocalisation automatique au chargement
- Liste des salles dans un rayon de 10 km
- Chaque salle : nom, adresse, ville, distance
- Bouton "Explorer les coachs de cette salle" → redirection ProspectDashboard avec filtre salle/ville
**Design :** Liste cards, icône MapPin, distance badge

---

#### `/prospect/devis` — ProspectDevis
**Fonctionnalités :**
- Formulaire de demande de devis : nom, prénom, email, téléphone, âge, taille, poids, niveau activité, type entraînement, objectif sportif, budget, pathologies/blessures, message
- Historique des devis envoyés (chargé par email)
- Toast notification succès/erreur
**Design :** Formulaire complet en une page, historique en bas

---

### FLOW INVITATION

---

#### `/invite/checkout` — InviteCheckout
**Fonctionnalités :**
- Récupère `token` en query param
- Charge prévisualisation de l'invitation (`GET preview`)
- Formulaire paiement Stripe : email, téléphone, nom carte, adresse
- Succès → `/invite/set-password?token=...`
**Design :** Layout checkout dark, récap offre invitation

---

#### `/invite/set-password` — InviteSetPassword
**Fonctionnalités :**
- Formulaire : nouveau mot de passe + confirmation
- Indicateur force mot de passe (4 niveaux)
- Submit → `POST /api/prospects/invitations/set-password/`
- Succès → écran de félicitations + redirection login
**Design :** Card centrée, barres force mot de passe colorées, Trophy en succès

---

### ONBOARDING COACH

---

#### `/onboarding/coach/step2` — CoachStep2
**Fonctionnalités :** Complétion profil coach (spécialités, ville, tarifs)

#### `/onboarding/coach/step3` — CoachStep3
**Fonctionnalités :** Finalisation onboarding (photo, bio)

---

### ADMIN

---

#### `/admin/login` — AdminLogin
**Fonctionnalités :** Login super admin distinct

#### `/admin/dashboard` — AdminDashboard
**Fonctionnalités :** Stats globales (coachs, athlètes, revenus)

#### `/admin/coachs` — AdminCoachList
**Fonctionnalités :** Liste coachs, toggle activation/désactivation

#### `/admin/gyms` — AdminGymList
**Fonctionnalités :** Liste des salles de sport

---

## Services API (frontend)

| Service | Responsabilité |
|---|---|
| `services/api.js` | Client Axios centralisé, header Authorization automatique |
| `services/authService.js` | login, register, logout, getCurrentUser, forgotPassword, resetPassword |
| `services/clientService.js` | getAllClients, createClient, updateClient, deleteClient |
| `services/coachService.js` | getAnalytics, getCoachProfile |
| `services/athleteService.js` | getDashboardStats, getStats, reserverSeance, annulerReservation |
| `services/calendarService.js` | getCoachCalendar, createSeance, updateSeance, deleteSeance |
| `services/messageService.js` | getContacts, getConversations, getMessages, sendMessage, markAsRead |
| `services/nutritionService.js` | getRecipes, saveRecipe, getPlans, savePlan, getAthletePlans |
| `services/productService.js` | getProducts, getCategories, createProduct, updateProduct, deleteProduct |
| `services/prospectService.js` | getPublicCoachs, getCheckoutPreview, payCheckout, activateAthlete, getCommandeHistory |
| `services/stravaService.js` | getStatus, connect, disconnect, sync, getActivities |
| `services/onboardingService.js` | saveCoachStep2, saveCoachStep3 |

## Contextes

| Contexte | Données exposées |
|---|---|
| `CartContext` | cart, addToCart, removeItemCompletely, decrementQuantity, subTotal, shippingFee, cartTotal, cartCount |
| (Auth géré via localStorage + authService) | authToken, user (id, email, name, role) |
