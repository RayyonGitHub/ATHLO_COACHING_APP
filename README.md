# ATHLO - Frontend Mobile/Web

ATHLO est une application de coaching sportif construite avec Expo, React Native et Expo Router.  
Ce depot contient principalement le frontend mobile/web exporte depuis Replit. Il est prevu pour etre connecte a un backend Django REST Framework separe.

## Fonctionnalites

- Authentification login/signup via API Django JWT
- Interface Coach et Athlete
- Dashboard coach avec KPI, seances et progression clients
- Dashboard athlete avec entrainement du jour, statistiques et planning
- Programmes, seances, clients/marketplace, chat et profil
- Design dark premium avec accent orange

Certaines pages utilisent encore des donnees mockees. L'authentification est deja preparee pour communiquer avec le backend Django.

## Stack Technique

- Expo 54
- React Native 0.81
- Expo Router
- TypeScript
- AsyncStorage
- pnpm workspace
- Backend cible: Django REST Framework + Simple JWT

## Structure Du Projet

```txt
.
├── artifacts/
│   ├── mobile/              # Application Expo / React Native
│   │   ├── app/             # Routes Expo Router
│   │   ├── components/      # Composants UI
│   │   ├── context/         # AuthContext
│   │   ├── hooks/           # Hooks frontend
│   │   ├── lib/             # Client API
│   │   └── package.json
│   ├── mockup-sandbox/      # Serveur de preview de composants
│   └── api-server/          # Artefact API Replit non utilise ici
├── package.json
├── pnpm-workspace.yaml
└── README.md
```

## Prerequis

- Node.js
- pnpm

- Expo CLI via `pnpm exec expo`
- Backend Django lance separement sur `http://localhost:8000`

## Installation

Depuis la racine du projet frontend :

```powershell
pnpm install
```

Sur Windows, ce projet peut necessiter des dependances natives ajoutees pour Rollup/Tailwind/Lightning CSS. Si elles manquent, installer:

```powershell
pnpm add -Dw @rollup/rollup-win32-x64-msvc lightningcss-win32-x64-msvc @tailwindcss/oxide-win32-x64-msvc --ignore-scripts
```

## Lancer Le Frontend Seulement

Depuis la racine du projet, en PowerShell:

```powershell
$env:EXPO_PUBLIC_API_URL="http://localhost:8000"
pnpm --dir artifacts/mobile exec expo start --web --localhost --port 8081
```

Puis ouvrir:

```txt
http://localhost:8081
```

## Lancer Le Backend Django

Le backend est dans un dossier separe:

```txt
C:\Users\youne\Desktop\archiweb_2026_projets_gr06_back
```

Commande:

```powershell
C:\Users\youne\Desktop\archiweb_2026_projets_gr06_back\venv\Scripts\python.exe C:\Users\youne\Desktop\archiweb_2026_projets_gr06_back\manage.py runserver 8000
```

Le frontend appelle ensuite:

```txt
http://localhost:8000/api
```

## Configuration API

Le client API se trouve ici:

```txt
artifacts/mobile/lib/api.ts
```

Par defaut:

- Web/iOS: `http://localhost:8000`
- Android emulator: `http://10.0.2.2:8000`

Pour changer l'URL du backend:

```powershell
$env:EXPO_PUBLIC_API_URL="http://localhost:8000"
```

## Authentification

Le frontend utilise les endpoints Django suivants:

```txt
POST /api/auth/login/
POST /api/auth/register/
POST /api/auth/token/refresh/
```

Le client `artifacts/mobile/lib/api.ts` ajoute automatiquement `Authorization: Bearer <access>` aux requetes authentifiees et tente un refresh via `/api/auth/token/refresh/` lorsqu'une reponse `401` est renvoyee.

La session est stockee dans AsyncStorage avec:

- access token JWT
- refresh token
- utilisateur connecte
- role backend: `coach`, `athlete` ou `prospect`

Dans le frontend, les roles sont actuellement adaptes comme suit:

- `coach` -> vue Coach
- `athlete` ou `prospect` -> vue Athlete/Client

## Configuration CORS Cote Django

Dans `settings.py` du backend, ajouter les URLs Expo locales:

```python
CORS_ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:8081",
    "http://127.0.0.1:8081",
]
```

Pendant le developpement, `CORS_ALLOW_ALL_ORIGINS = True` peut fonctionner, mais il est preferable de configurer explicitement les origines autorisees.

## Scripts Utiles

Depuis la racine du workspace:

```powershell
pnpm --filter @workspace/mobile run typecheck
pnpm run typecheck
pnpm run build
```

Depuis `artifacts/mobile`:

````$env:EXPO_PUBLIC_API_URL="http://localhost:8000"
pnpm --dir artifacts/mobile exec expo start --web --localhost --port 8082
````

```powershell
pnpm exec expo start --web --localhost --port 8081
```

Depuis la racine, sans changer de dossier:

```powershell
pnpm --dir artifacts/mobile exec expo start --web --localhost --port 8081
```

## Etat Actuel

Fait:

- Frontend Expo lance sur le web
- Client API centralise
- Login/signup connectes au backend Django
- Stockage JWT dans AsyncStorage
- Verification TypeScript OK

A faire:

- Connecter dashboard aux endpoints Django
- Connecter programmes, seances et calendrier
- Connecter clients/marketplace
- Connecter chat/messages
- Ajouter reset password
- Ajouter nutrition, boutique, paiements, factures
- Ajouter gestion fine des roles `prospect`, `athlete`, `coach`

## Endpoints Backend Principaux

Exemples deja disponibles cote Django:

```txt
/api/auth/login/
/api/auth/register/
/api/coach/me/
/api/athlete/me/
/api/prospect/me/
/api/programmes/
/api/seances/
/api/exercices/
/api/clients/
/api/messages/conversations/
/api/nutrition/recipes/
/api/nutrition/plans/
/api/shop/products/
/api/shop/orders/
```

## Notes De Securite

Le backend contient des secrets dans `settings.py` dans la version actuelle. Avant toute mise en ligne ou partage public:

- deplacer les secrets dans `.env`
- regenerer les cles exposees
- ne pas commiter `.env`
- desactiver `DEBUG=True` en production
- configurer `ALLOWED_HOSTS`

## Workflow Recommande

1. Lancer le backend Django sur `http://localhost:8000`
2. Lancer le frontend Expo sur `http://localhost:8081`
3. Tester signup/login
4. Connecter les ecrans existants un par un aux endpoints Django
5. Ajouter les ecrans manquants selon les modules backend

