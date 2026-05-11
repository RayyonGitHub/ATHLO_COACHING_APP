# ATHLO - Plan De Developpement Mobile Sur 2 Semaines

## 1. Objectif Du Projet

ATHLO est une application mobile/web de coaching sportif. Elle met en relation des coachs, des athletes et des prospects autour d'un parcours complet:

- inscription et connexion des utilisateurs
- gestion des roles: coach, athlete, prospect
- suivi des seances sportives
- creation et consultation de programmes
- gestion des clients par les coachs
- marketplace de coachs pour les prospects
- messagerie interne
- notifications
- nutrition
- boutique, commandes, paiements et factures
- integrations externes comme Google Calendar et Strava

Le projet est separe en deux parties:

- frontend mobile: Expo / React Native
- backend: Django REST Framework avec JWT

Le backend Django est deja assez complet. Le frontend mobile est visuellement avance, mais il contient encore beaucoup de donnees statiques/mockees. Le principal travail restant consiste donc a connecter progressivement les ecrans mobiles aux vrais endpoints Django.

## 2. Etat Actuel Du Frontend

Le frontend se trouve dans:

```txt
artifacts/mobile/
```

Technologies utilisees:

- Expo 54
- React Native
- Expo Router
- TypeScript
- AsyncStorage
- pnpm

Ecrans deja presents:

- login
- signup
- onboarding role
- dashboard
- schedule
- programs
- clients/marketplace
- chat
- profile

Composants UI deja presents:

- cartes
- boutons
- badges
- progress bars
- widgets statistiques
- cards de seance
- headers de section

Ce qui est deja connecte au backend:

- client API centralise dans `artifacts/mobile/lib/api.ts`
- login via `POST /api/auth/login/`
- signup via `POST /api/auth/register/`
- stockage JWT dans AsyncStorage
- stockage du user connecte

Ce qui est encore mocke:

- dashboard coach
- dashboard athlete
- programmes
- exercices
- seances
- planning
- clients
- marketplace
- chat
- profil
- notifications
- nutrition
- boutique

## 3. Etat Actuel Du Backend

Le backend Django se trouve dans:

```txt
C:\Users\youne\Desktop\archiweb_2026_projets_gr06_back
```

Technologies utilisees:

- Django
- Django REST Framework
- Simple JWT
- SQLite en local
- django-cors-headers
- Stripe
- Google Calendar
- Strava

Endpoints importants:

```txt
/api/auth/login/
/api/auth/register/
/api/auth/forgot-password/
/api/auth/reset-password/
/api/auth/token/refresh/
/api/auth/change-password/

/api/coach/me/
/api/athlete/me/
/api/prospect/me/

/api/clients/
/api/exercices/
/api/programmes/
/api/seances/
/api/indisponibilites/
/api/notifications/
/api/notifications-athlete/

/api/athlete/dashboard-stats/
/api/athlete/stats/
/api/coach/analytics/

/api/messages/contacts/
/api/messages/conversations/
/api/messages/conversations/<id>/
/api/messages/conversations/<id>/messages/
/api/messages/conversations/<id>/read/

/api/prospects/coachs/
/api/prospects/salles/
/api/prospects/devis/

/api/nutrition/recipes/
/api/nutrition/plans/

/api/shop/products/
/api/shop/categories/
/api/shop/orders/
/api/shop/create-intent/

/api/google-calendar/status/
/api/google-calendar/connect/
/api/google-calendar/disconnect/

/api/athlete/integrations/status/
/api/athlete/integrations/strava/connect/
/api/athlete/integrations/strava/sync/
/api/athlete/integrations/activities/
```

## 4. Probleme Principal A Resoudre

Le backend est riche, mais le frontend ne consomme presque pas encore ses donnees.

Le projet doit donc etre organise autour d'une integration progressive:

1. stabiliser l'authentification
2. recuperer les profils connectes
3. remplacer les mocks par des appels API
4. ajouter les ecrans manquants prioritaires
5. tester les parcours complets
6. corriger les bugs UI, navigation et API

## 5. Priorites Fonctionnelles

### Priorite 1 - Indispensable Pour Une Demo Finale

- connexion avec backend Django
- inscription avec backend Django
- persistance de session JWT
- logout
- affichage du bon role apres connexion
- dashboard coach avec vraies donnees
- dashboard athlete avec vraies donnees
- programmes connectes
- planning/seances connectes
- profil connecte

### Priorite 2 - Important Pour Une App Complete

- liste clients cote coach
- marketplace des coachs cote prospect/athlete
- messagerie
- notifications
- exercices
- creation/modification de programmes
- reservation/annulation de seance

### Priorite 3 - Bonus Si Le Temps Le Permet

- nutrition
- boutique
- commandes
- paiements Stripe
- factures
- Google Calendar
- Strava
- admin mobile

## 6. Architecture Frontend Recommandee

Il faut eviter de mettre les appels API directement dans tous les ecrans.

Organisation recommandee:

```txt
artifacts/mobile/
├── lib/
│   ├── api.ts
│   ├── auth-api.ts
│   ├── profile-api.ts
│   ├── programs-api.ts
│   ├── sessions-api.ts
│   ├── messages-api.ts
│   └── shop-api.ts
├── context/
│   └── AuthContext.tsx
├── hooks/
│   ├── useDashboard.ts
│   ├── usePrograms.ts
│   ├── useSessions.ts
│   └── useMessages.ts
└── app/
    ├── (auth)/
    └── (tabs)/
```

Principe:

- `lib/api.ts`: requetes HTTP generiques
- `lib/*-api.ts`: fonctions par domaine metier
- `hooks/*`: logique de chargement des donnees
- `app/*`: UI et navigation uniquement

## 7. Taches Techniques A Faire

### Authentification

- afficher les messages d'erreur backend
- gerer refresh token
- ajouter logout complet
- ajouter forgot password
- ajouter reset password
- ajouter chargement du profil apres login
- supprimer le texte de demo `Tip: use "coach@"`

### Profils

- connecter `/api/coach/me/`
- connecter `/api/athlete/me/`
- connecter `/api/prospect/me/`
- adapter l'UI selon le role reel
- prevoir un etat si le profil est incomplet

### Dashboard Coach

- connecter `/api/coach/analytics/`
- connecter `/api/seances/`
- connecter `/api/clients/`
- afficher:
  - nombre de clients actifs
  - seances du jour
  - revenus si disponible
  - progression clients
  - notifications recentes

### Dashboard Athlete

- connecter `/api/athlete/dashboard-stats/`
- connecter `/api/athlete/stats/`
- connecter `/api/programmes/`
- connecter `/api/seances/`
- afficher:
  - prochain entrainement
  - progression programme
  - statistiques
  - seances a venir

### Programmes

- remplacer les tableaux statiques par `/api/programmes/`
- afficher details du programme
- afficher seances du programme
- afficher exercices de chaque seance
- cote coach: ajouter creation programme si possible
- cote athlete: consultation uniquement

### Planning / Seances

- connecter `/api/seances/`
- afficher les seances par date
- afficher statut: completee, a venir, ratee
- gerer inscription/reservation athlete
- gerer annulation athlete
- cote coach: creation et modification de seance

### Clients / Marketplace

- cote coach:
  - connecter `/api/clients/`
  - afficher liste clients
  - afficher details client
  - afficher progression client

- cote prospect/athlete:
  - connecter `/api/prospects/coachs/`
  - afficher marketplace coachs
  - afficher tarifs, specialites, avis
  - preparer flow checkout

### Chat

- connecter `/api/messages/contacts/`
- connecter `/api/messages/conversations/`
- connecter `/api/messages/conversations/<id>/messages/`
- envoyer un message
- marquer une conversation comme lue
- gerer etat vide

### Profil

- afficher les donnees du profil connecte
- ajouter logout
- ajouter modification de quelques informations simples
- ajouter change password
- afficher role utilisateur

## 8. Planning Detaille Sur Deux Semaines

### Semaine 1 - Connexion Backend Et Parcours Principal

#### Jour 1 - Stabilisation Auth Et Setup

Objectif: avoir une base propre.

Taches:

- verifier que backend Django tourne sur `localhost:8000`
- verifier que frontend Expo tourne sur `localhost:8081`
- verifier CORS
- tester signup/login
- corriger les erreurs 400/401
- nettoyer les messages de demo
- documenter les commandes de lancement

Livrable:

- login/signup fonctionnels avec backend
- session persistante
- README utilisable

#### Jour 2 - Profil Et Role Reel

Objectif: savoir qui est connecte et afficher la bonne experience.

Taches:

- ajouter `profile-api.ts`
- appeler `/api/coach/me/`, `/api/athlete/me/` ou `/api/prospect/me/`
- stocker le role reel
- gerer les profils incomplets
- adapter navigation selon role

Livrable:

- app reconnait vraiment coach/athlete/prospect
- profil minimal affiche de vraies donnees

#### Jour 3 - Dashboard Coach

Objectif: remplacer les donnees statiques du dashboard coach.

Taches:

- connecter `/api/coach/analytics/`
- connecter `/api/clients/`
- connecter `/api/seances/`
- afficher vraies statistiques
- ajouter etats loading/error/empty

Livrable:

- dashboard coach connecte au backend

#### Jour 4 - Dashboard Athlete

Objectif: remplacer les donnees statiques du dashboard athlete.

Taches:

- connecter `/api/athlete/dashboard-stats/`
- connecter `/api/athlete/stats/`
- connecter `/api/programmes/`
- connecter `/api/seances/`
- afficher prochain entrainement et progression

Livrable:

- dashboard athlete connecte au backend

#### Jour 5 - Programmes Et Exercices

Objectif: rendre l'onglet programmes utile.

Taches:

- creer `programs-api.ts`
- charger `/api/programmes/`
- charger `/api/exercices/`
- afficher details programme
- afficher exercices dans les seances
- supprimer les tableaux mockes

Livrable:

- onglet programmes connecte

#### Jour 6 - Planning Et Seances

Objectif: connecter le calendrier/seances.

Taches:

- creer `sessions-api.ts`
- charger `/api/seances/`
- grouper les seances par date
- afficher details seance
- ajouter action reservation/annulation athlete
- afficher les conflits ou erreurs backend

Livrable:

- planning/seances connectes

#### Jour 7 - Stabilisation Semaine 1

Objectif: rendre le parcours principal demo-ready.

Taches:

- tester login coach
- tester login athlete
- tester navigation tabs
- corriger erreurs UI
- corriger erreurs TypeScript
- verifier responsive web/mobile
- noter les bugs restants

Livrable:

- version demo de base utilisable

## Semaine 2 - Fonctionnalites Completes Et Finition

#### Jour 8 - Clients Et Marketplace

Objectif: rendre l'onglet clients/marketplace fonctionnel.

Taches:

- cote coach: connecter `/api/clients/`
- cote athlete/prospect: connecter `/api/prospects/coachs/`
- afficher details coach/client
- ajouter filtres simples
- gerer etats vides

Livrable:

- liste clients coach
- marketplace coachs

#### Jour 9 - Messagerie

Objectif: connecter le chat.

Taches:

- creer `messages-api.ts`
- charger conversations
- charger messages d'une conversation
- envoyer un message
- marquer comme lu
- afficher contacts disponibles

Livrable:

- messagerie fonctionnelle de base

#### Jour 10 - Profil, Parametres Et Mot De Passe

Objectif: finaliser les ecrans compte utilisateur.

Taches:

- afficher profil reel
- ajouter logout
- connecter change password
- ajouter forgot/reset password si pas encore fait
- ajouter informations role
- ajouter preferences notifications si possible

Livrable:

- profil propre et exploitable

#### Jour 11 - Nutrition Et Notifications

Objectif: ajouter des modules secondaires visibles.

Taches:

- connecter `/api/nutrition/recipes/`
- connecter `/api/nutrition/plans/`
- connecter `/api/notifications/`
- connecter `/api/notifications-athlete/`
- ajouter badge de notifications

Livrable:

- nutrition consultable
- notifications visibles

#### Jour 12 - Boutique Et Commandes

Objectif: exposer la partie shop sans forcement finaliser tout Stripe.

Taches:

- connecter `/api/shop/products/`
- connecter `/api/shop/categories/`
- connecter `/api/athlete/commandes/`
- afficher produits
- afficher historique commandes
- preparer integration paiement

Livrable:

- boutique consultable
- historique commandes visible

#### Jour 13 - Tests, Bugs Et Qualite

Objectif: rendre l'application stable.

Taches:

- typecheck complet
- verifier navigation
- verifier erreurs API
- verifier affichage loading/error/empty
- tester avec backend vide
- tester avec donnees existantes
- corriger bugs critiques

Livrable:

- app stable pour presentation

#### Jour 14 - Finalisation Et Demo

Objectif: preparer la livraison.

Taches:

- nettoyer textes de debug
- nettoyer logs inutiles
- mettre a jour README
- ajouter captures si necessaire
- preparer scenario de demo
- verifier lancement frontend/backend depuis zero

Livrable:

- app mobile prete pour demo finale
- documentation a jour
- liste claire des limites restantes

## 9. Repartition Possible Du Travail

Si deux developpeurs travaillent en parallele:

### Developpeur 1 - Integration API Et Auth

- API client
- AuthContext
- profils
- dashboard
- hooks de donnees
- gestion erreurs/loading

### Developpeur 2 - Ecrans Et UX

- programmes
- planning
- marketplace
- chat
- profil
- responsive et finition UI

Chaque jour, il faut integrer les changements ensemble et faire un test rapide.

## 10. Definition Of Done

Une fonctionnalite est terminee si:

- elle utilise les vrais endpoints Django
- elle gere loading
- elle gere erreur API
- elle gere etat vide
- elle marche avec un token JWT
- elle ne casse pas le typecheck
- elle fonctionne apres refresh de la page web
- elle fonctionne avec un utilisateur coach et/ou athlete selon le cas

## 11. Risques A Surveiller

### Backend

- CORS mal configure
- endpoints qui retournent des formats differents de l'UI
- profils incomplets apres inscription
- secrets exposes dans `settings.py`
- certaines integrations comme Stripe/Google/Strava demandent des cles valides

### Frontend

- beaucoup de donnees encore mockees
- role `prospect` pas encore traite separement
- refresh token pas encore automatise
- ecrans manquants pour certains modules backend
- Expo web peut etre lent au premier bundle

## 12. Ordre Recommande Des Prochains Commits

1. `feat(auth): connect mobile auth to Django JWT`
2. `feat(api): add typed API modules`
3. `feat(profile): load current user profile`
4. `feat(dashboard): connect coach and athlete dashboards`
5. `feat(programs): load programs and exercises from API`
6. `feat(schedule): connect sessions calendar`
7. `feat(clients): connect coach clients and marketplace`
8. `feat(messages): connect conversations and messages`
9. `feat(profile): add account settings and logout`
10. `docs: update setup and project roadmap`

## 13. Commandes De Developpement

Frontend:

```powershell
cd C:\Users\youne\Downloads\ReplitExport-younesfr622\Asset-Manager\artifacts\mobile
$env:EXPO_PUBLIC_API_URL="http://localhost:8000"
pnpm exec expo start --web --localhost --port 8081
```

Backend:

```powershell
cd C:\Users\youne\Desktop\archiweb_2026_projets_gr06_back
.\venv\Scripts\activate
python manage.py runserver 8000
```

Typecheck frontend:

```powershell
cd C:\Users\youne\Downloads\ReplitExport-younesfr622\Asset-Manager
pnpm --filter @workspace/mobile run typecheck
```

## 14. Conclusion

Le projet est bien parti parce que:

- le backend contient deja beaucoup de modules utiles
- le frontend a deja une bonne base visuelle
- l'authentification commence deja a etre connectee

Le plus important maintenant est de ne pas ajouter trop de nouvelles fonctionnalites en meme temps. Il faut d'abord rendre fiables les parcours principaux:

1. connexion
2. role utilisateur
3. dashboard
4. programmes
5. seances
6. profil

Une fois ces bases solides, les modules secondaires comme nutrition, boutique, paiement et integrations externes pourront etre ajoutes plus proprement.

