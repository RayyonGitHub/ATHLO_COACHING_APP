# Athlo - Application Mobile & Web (Expo / React Native)

Athlo est une plateforme de coaching sportif disponible sur **iOS**, **Android** et **Web**,
construite avec **Expo 54** et **React Native 0.81**.

Ce dépôt contient l'application mobile/web (Expo Router), connectée au back-end Django REST Framework.

---

## Contexte du projet

Le projet fait partie du programme **ArchiWeb 2026**.
L'application mobile est un portail multi-rôles permettant à chaque type d'utilisateur d'accéder à ses fonctionnalités depuis un appareil mobile ou un navigateur.

---

## Rôles utilisateurs

| Rôle | Espace | Description |
| ---- | ------ | ----------- |
| **Coach** | `/(tabs)/coach/` | Gestion clients, séances, programmes, boutique, analytics |
| **Athlète** | `/(tabs)/athlete/` | Suivi séances, programmes, achats, statistiques |
| **Prospect** | `/(tabs)/prospect/` | Découverte coachs, salles, devis, inscription |
| **Responsable** | `/(tabs)/responsable/` | Supervision salle, coachs affiliés, planning |

---

## Fonctionnalités

### Coach

- **Dashboard** : graphique 7 jours, KPIs (clients, séances, revenus), prochaines séances
- **Calendrier** : vue mensuelle avec séances, indisponibilités et congés
- **Clients** : liste des athlètes assignés avec fiches détaillées
- **Programmes** : création, édition et suppression de programmes d'entraînement
- **Exercices** : bibliothèque d'exercices par catégorie (Force, Cardio, Souplesse, Altero, Gym)
- **Messagerie** : conversations individuelles et de groupe avec pièces jointes
- **Nutrition** : gestion de recettes et création de plans alimentaires avec macros
- **Boutique** : gestion des produits (physiques/numériques) avec suivi des stocks
- **Analytics** : taux de complétion des séances, revenus, KPIs clés
- **Paramètres** : profil, tarifs (séance/pack/abonnement), intégration Stripe Connect

### Athlète

- **Dashboard** : carte séance du jour, objectifs quotidiens, statistiques de santé
- **Suivi d'entraînement** : enregistrement des performances par exercice (séries, reps, poids, timer)
- **Calendrier** : inscription et annulation de séances
- **Programmes** : visualisation des programmes assignés par le coach
- **Statistiques** : KPIs de progression, historique de volume, distribution musculaire
- **Boutique** : navigation par catégorie, panier, paiement Stripe
- **Achats de séances** : top-up de crédits (pack ou séance unique) via Stripe
- **Nutrition** : consultation des plans alimentaires achetés avec détail des macros
- **Factures** : historique des commandes avec téléchargement PDF
- **Messagerie** : contact du coach et conversations
- **Intégrations** : connexion Strava (synchronisation des activités)
- **Paramètres** : profil, gestion des intégrations, changement de mot de passe

### Prospect

- **Annuaire des coachs** : liste avec filtres (spécialité, distance, prix, note)
- **Salles de sport** : carte et liste des salles à proximité (géolocalisation)
- **Devis** : demande de devis auprès d'un coach
- **Achat et inscription** : paiement Stripe, complétion du profil, activation en athlète

### Responsable de salle

- **Dashboard** : KPIs (séances du jour, coachs actifs, taux d'occupation, revenus)
- **Planning** : vue des séances par date
- **Supervision des coachs** : liste des coachs actifs, nombre de séances, chiffre d'affaires
- **Statistiques** : présence mensuelle, capacité, heures de pointe

---

## Stack technique

| Catégorie | Technologie | Version |
| --------- | ----------- | ------- |
| Framework | Expo | 54.0.0 |
| Mobile | React Native | 0.81.5 |
| Web | React | 19.1.0 |
| Langage | TypeScript | 5.9.2 (strict) |
| Routing | Expo Router | 6.0.23 |
| Styling | NativeWind (Tailwind pour RN) | 4.1.23 |
| Animations | React Native Reanimated | 4.1.1 |
| Stockage | AsyncStorage | 2.2.0 |
| Paiements | @stripe/stripe-react-native | 0.50.3 |
| Calendrier | react-native-calendars | 1.1314.0 |
| Graphiques | react-native-chart-kit | 6.12.2 |
| Intégrations | expo-web-browser, expo-auth-session | — |
| Géolocalisation | expo-location | 19.0.8 |
| Fichiers | expo-image-picker, expo-file-system | — |
| Gestionnaire de paquets | pnpm workspace | — |

---

## Structure du projet

```text
endyearproject_2026_app/
├── artifacts/
│   └── mobile/                  # Application Expo / React Native
│       ├── app/                 # Routes Expo Router (file-based)
│       │   ├── _layout.tsx      # Layout racine (AuthProvider, CartProvider, Stripe)
│       │   ├── (auth)/          # Écrans publics (login, register, reset...)
│       │   └── (tabs)/          # Espaces par rôle (coach, athlete, prospect, responsable)
│       ├── components/          # Composants réutilisables
│       │   ├── ui/              # Bibliothèque UI de base (Button, Card, Input, Badge...)
│       │   ├── CheckoutFlow.*   # Flux de paiement (web et native)
│       │   ├── StripeWrapper.*  # Provider Stripe
│       │   ├── SideDrawer.tsx   # Navigation latérale
│       │   └── Toast.tsx        # Notifications toast
│       ├── context/             # État global React
│       │   ├── AuthContext.tsx  # Authentification + profil utilisateur
│       │   ├── CartContext.tsx  # Panier d'achats
│       │   └── DrawerContext.tsx# État du tiroir de navigation
│       ├── hooks/               # Hooks de données (useDashboard, useSessions...)
│       ├── lib/                 # Client API et types TypeScript
│       │   ├── api.ts           # Client HTTP central (fetch + JWT + refresh)
│       │   ├── types.ts         # Interfaces TypeScript
│       │   └── *-api.ts         # Clients API par domaine
│       ├── app.json             # Configuration Expo (bundle ID, scheme, plugins)
│       ├── eas.json             # Configuration EAS Build
│       └── .env                 # Variables d'environnement
├── README.md                    # Ce fichier
├── BACKEND_API.md               # Documentation complète des endpoints API
├── FRONTEND_WEB.md              # Documentation du front-end web
├── MIGRATION_MAP.md             # Guide de migration web → mobile
└── context.md                   # Architecture et design system
```

---

## Prérequis

- [Node.js](https://nodejs.org/) 18+
- [pnpm](https://pnpm.io/) (`npm install -g pnpm`)
- Back-end Django démarré sur `http://localhost:8000`

---

## Installation

Depuis la racine du projet :

```powershell
pnpm install
```

Sur Windows, si des dépendances natives manquent (Rollup, LightningCSS) :

```powershell
pnpm add -Dw @rollup/rollup-win32-x64-msvc lightningcss-win32-x64-msvc @tailwindcss/oxide-win32-x64-msvc --ignore-scripts
```

---

## Configuration des variables d'environnement

Créez ou éditez le fichier `artifacts/mobile/.env` :

```env
# URL du back-end Django
EXPO_PUBLIC_API_URL=http://localhost:8000

# Clé publique Stripe (mode test)
EXPO_PUBLIC_STRIPE_KEY=pk_test_...
```

> Sur Android, l'émulateur ne peut pas accéder à `localhost` — utilisez `http://10.0.2.2:8000` à la place.

> Toutes les variables exposées au client doivent être préfixées par `EXPO_PUBLIC_`.

---

## Lancer l'application

```powershell
# Web (navigateur)
$env:EXPO_PUBLIC_API_URL="http://localhost:8000"
pnpm --dir artifacts/mobile exec expo start --web --localhost --port 8081
```

Puis ouvrir : `http://localhost:8081`

```powershell
# Android
pnpm --dir artifacts/mobile exec expo start --android

# iOS (macOS uniquement)
pnpm --dir artifacts/mobile exec expo start --ios
```

---

## Scripts disponibles

| Commande | Description |
| -------- | ----------- |
| `pnpm --dir artifacts/mobile exec expo start --web` | Lance l'app en mode web |
| `pnpm --filter @workspace/mobile run typecheck` | Vérification TypeScript |
| `pnpm run build` | Build de production |
| `eas build --platform all` | Build iOS + Android via EAS |

---

## Authentification

L'application utilise le même mécanisme JWT que le front-end web :

1. `POST /api/auth/login/` → reçoit `{ token, refresh, user: { role } }`
2. Stockage dans AsyncStorage : `authToken`, `refreshToken`, `authUser`
3. Chaque requête inclut `Authorization: Bearer <authToken>`
4. Sur erreur 401 → refresh automatique via `/api/auth/token/refresh/`
5. Sur échec du refresh → déconnexion et redirection vers `/(auth)/login`

**Détection du rôle :**

Le rôle est renvoyé par le back-end dans la réponse de login.
Il détermine l'espace de navigation affiché :

- `coach` → `/(tabs)/coach/`
- `athlete` → `/(tabs)/athlete/`
- `prospect` → `/(tabs)/prospect/`
- `responsable` → `/(tabs)/responsable/`

**Liens profonds (deep links) :**

- `athlo://reset-password?uid=...&token=...` — réinitialisation du mot de passe
- `athlo://strava/callback` — callback OAuth Strava

---

## Configuration CORS côté Django

Pour autoriser les requêtes depuis l'app Expo, ajouter à `settings.py` :

```python
CORS_ALLOWED_ORIGINS = [
    "http://localhost:5173",   # Front-End Web
    "http://localhost:8081",   # App Expo Web
    "http://127.0.0.1:8081",
]
```

---

## Design system

L'app utilise un thème sombre avec une palette de tokens définie dans `lib/design-tokens.ts` :

| Token | Valeur | Usage |
| ----- | ------ | ----- |
| `C.primary` | `#FF6B00` | Accent orange (CTA, onglet actif) |
| `C.bg` | `#121212` | Fond principal |
| `C.card` | `#1E1E1E` | Fond des cartes |
| `C.text` | `#FFFFFF` | Texte principal |
| `C.textSub` | `#9CA3AF` | Texte secondaire |
| `C.success` | `#22C55E` | Succès |
| `C.danger` | `#EF4444` | Erreur / suppression |

---

## Documentation complémentaire

- [BACKEND_API.md](BACKEND_API.md) — tous les endpoints API documentés
- [FRONTEND_WEB.md](FRONTEND_WEB.md) — documentation du front-end web
- [MIGRATION_MAP.md](MIGRATION_MAP.md) — guide de migration écran par écran (web → mobile)
- [context.md](context.md) — architecture, design system et conventions de code

---

## Auteur

- **Groupe 6 ArchiWeb 2026**
