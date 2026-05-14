# MIGRATION_MAP.md — Web → Mobile ATHLO

> Référence croisée : FRONTEND_WEB.md + BACKEND_API.md  
> Mobile : Expo 54 / React Native / TypeScript / Expo Router  
> Convention chemins : `app/(auth)/`, `app/(tabs)/coach/`, `app/(tabs)/athlete/`, `app/(tabs)/prospect/`

---

## Légende

| Symbole | Signification |
|---|---|
| ✅ | Identique — même logique, même endpoints |
| 🔄 | Adapté — même endpoints, UI/UX repensée mobile |
| ⚠️ | Spécifique mobile — contrainte ou feature nouvelle |
| ❌ | Non migré — hors scope app mobile |

---

## 1. AUTHENTIFICATION

---

### Login `/login` → `app/(auth)/login.tsx`

**Endpoints :** `POST /api/auth/login/` · `POST /api/auth/token/refresh/`  
**Status :** 🔄

| Web | Mobile |
|---|---|
| Layout split image/formulaire | Formulaire centré, logo en haut |
| localStorage pour le token | AsyncStorage |
| Redirection React Router | `router.replace()` Expo Router |
| Modale "Mot de passe oublié" inline | Lien → écran séparé `forgot-password.tsx` |

**Adaptations mobile :**
- ⚠️ `KeyboardAvoidingView` obligatoire (clavier masque les inputs)
- ⚠️ `secureTextEntry` sur le champ password (pas de toggle natif sur iOS)
- ✅ Affichage erreurs API identique (400, 401)
- ✅ Détection rôle post-login identique → redirection selon rôle

---

### Register `/register` → `app/(auth)/register.tsx`

**Endpoints :** `POST /api/auth/register/` · `POST /api/auth/login/`  
**Status :** 🔄

| Web | Mobile |
|---|---|
| Sélection rôle par pills | Sélection rôle par pills (TouchableOpacity) |
| Image de fond | Pas d'image de fond |
| Redirect onboarding coach | `router.push('/onboarding/step2')` |

**Adaptations mobile :**
- ⚠️ `KeyboardAvoidingView` + `ScrollView` (formulaire peut être masqué)
- ✅ Mêmes champs : fullName, email, password, role
- ✅ Mêmes rôles disponibles : coach / prospect

---

### Forgot Password (modale web) → `app/(auth)/forgot-password.tsx`

**Endpoints :** `POST /api/auth/forgot-password/`  
**Status :** 🔄

| Web | Mobile |
|---|---|
| Modale dans la page Login | Écran dédié |
| Fermer → retour login | Bouton retour Expo Router |

---

### Reset Password `/reset-password` → `app/(auth)/reset-password.tsx`

**Endpoints :** `POST /api/auth/reset-password/`  
**Status :** ⚠️

| Web | Mobile |
|---|---|
| Reçoit uid+token via URL query params | Reçoit via deep link `athlo://reset-password?uid=...&token=...` |
| React Router useSearchParams | Expo Linking + useLocalSearchParams |

**Adaptations mobile :**
- ⚠️ Configurer deep link dans `app.json` : `scheme: "athlo"`
- ✅ Indicateur force mot de passe identique (4 niveaux)
- ✅ Mêmes validations

---

### Change Password (modale web) → `app/(tabs)/[role]/settings/change-password.tsx`

**Endpoints :** `POST /api/auth/change-password/`  
**Status :** 🔄 — Écran dédié au lieu d'une modale

---

## 2. ESPACE COACH

---

### Dashboard Coach `/coach/dashboard` → `app/(tabs)/coach/index.tsx`

**Endpoints :** `GET /api/clients/` · `GET /api/coach/analytics/` · `GET /api/seances/`  
**Status :** 🔄

| Web | Mobile |
|---|---|
| Simple liste de clients | Dashboard enrichi : KPIs + liste clients + séances du jour |
| Sidebar de navigation | Tab bar en bas |
| NotificationBell dans Header | Badge sur onglet Notifications ou icône dans header |

**Adaptations mobile :**
- 🔄 Regrouper : analytics summary + clients récents + prochaines séances
- ⚠️ `FlatList` pour la liste clients (pas de `<ul>`)
- ⚠️ Pull-to-refresh (`RefreshControl`) sur la FlatList
- ✅ Même hook `useDashboard` (Promise.all sur 3 endpoints)

---

### Programmes Coach `/coach/programmes` → `app/(tabs)/coach/programmes.tsx`

**Endpoints :** `GET /api/programmes/` · `POST /api/programmes/` · `GET /api/clients/` · `PATCH /api/seances/<id>/`  
**Status :** 🔄

| Web | Mobile |
|---|---|
| Liste + modale détail + modale planification | Liste → navigation vers écran détail |
| Modale création programme | BottomSheet ou écran modal |
| Modale planification séance | BottomSheet date/heure |

**Adaptations mobile :**
- 🔄 Navigation : `programmes/` → `programmes/[id].tsx` → `programmes/[id]/seances/[seanceId].tsx`
- ⚠️ DateTimePicker natif (`@react-native-community/datetimepicker`) pour planifier
- ⚠️ `FlatList` imbriquées (programmes → séances → exercices)
- ✅ Mêmes endpoints, même logique CRUD

---

### Exercices Coach `/coach/exercices` → `app/(tabs)/coach/exercices.tsx`

**Endpoints :** `GET /api/exercices/` · `POST /api/exercices/` · `PATCH /api/exercices/<id>/` · `DELETE /api/exercices/<id>/`  
**Status :** 🔄

| Web | Mobile |
|---|---|
| Grid 2-3 colonnes | FlatList 2 colonnes (`numColumns={2}`) |
| Modale création | BottomSheet ou écran modal |
| Input recherche | `TextInput` avec filtre local |

**Adaptations mobile :**
- ⚠️ Pas de `<select>` → `Picker` ou roue de sélection pour la catégorie
- ✅ Mêmes champs formulaire
- ✅ Même filtre local (nom + muscle)

---

### Calendrier Coach `/coach/calendrier` → `app/(tabs)/coach/calendar.tsx`

**Endpoints :** `GET /api/calendar/coach/<id>/` · `POST /api/seances/` · `PATCH /api/seances/<id>/` · `DELETE /api/seances/<id>/` · `GET /api/indisponibilites/` · `POST /api/indisponibilites/`  
**Status :** ⚠️ **Refonte significative**

| Web | Mobile |
|---|---|
| FullCalendar (lib web) | `react-native-calendars` ou agenda custom |
| Vue mois/semaine/jour | Vue semaine horizontale scrollable + agenda liste |
| Modale d'ajout au clic date | BottomSheet au tap sur date |
| Modale d'édition au clic événement | BottomSheet détail événement |
| Export ICS (URL) | Partage natif `Share.share()` avec l'URL |
| Google Calendar dans paramètres | OAuth via `expo-auth-session` |

**Adaptations mobile :**
- ⚠️ FullCalendar incompatible React Native → utiliser `react-native-calendars`
- ⚠️ Gestion participants séances collectives dans un BottomSheet scrollable
- ⚠️ Statut inscription (CONFIRME/ATTENTE/ABSENT) via swipe ou menu contextuel
- ✅ Mêmes endpoints calendrier
- ❌ Export ICS en téléchargement direct → remplacer par partage URL

---

### Analytics Coach `/coach/analytics` → `app/(tabs)/coach/analytics.tsx`

**Endpoints :** `GET /api/coach/analytics/`  
**Status :** 🔄

| Web | Mobile |
|---|---|
| Grid 3 KPI cards | ScrollView vertical, 3 cards empilées ou 2 colonnes |
| Recharts AreaChart | `react-native-chart-kit` ou `victory-native` |

**Adaptations mobile :**
- 🔄 Graphique en pleine largeur (responsive automatique)
- ⚠️ `victory-native` recommandé (meilleur support RN que Recharts)
- ✅ Mêmes données, même endpoint

---

### Messages Coach `/coach/messages` → `app/(tabs)/coach/messages.tsx`

**Endpoints :** `GET /api/messages/contacts/` · `GET /api/messages/conversations/` · `GET /api/messages/conversations/<id>/messages/` · `POST /api/messages/conversations/<id>/messages/` · `POST /api/messages/conversations/<id>/read/`  
**Status :** ⚠️ **Contraintes mobile importantes**

| Web | Mobile |
|---|---|
| Layout 2 panneaux côte à côte | Navigation : liste convs → écran messages |
| Scroll automatique vers dernier message | `FlatList` inversée (`inverted`) |
| Input en bas fixe | `KeyboardAvoidingView` + input fixé en bas |
| Emoji picker overlay | BottomSheet emojis |
| Pièces jointes | `expo-image-picker` + `expo-document-picker` |
| Panneau info latéral | Écran séparé ou BottomSheet |

**Adaptations mobile :**
- ⚠️ Clavier masque l'input → `KeyboardAvoidingView` avec `behavior="padding"` sur iOS, `behavior="height"` sur Android
- ⚠️ `FlatList inverted` pour afficher les messages du bas vers le haut
- ⚠️ Polling messages toutes les 5-10s (ou WebSocket si dispo)
- ⚠️ Upload fichiers via `expo-image-picker` (photos) + `expo-document-picker` (docs)
- ✅ Mêmes endpoints messagerie
- ✅ Badge non-lus identique

---

### Nutrition Coach `/coach/nutrition` → `app/(tabs)/coach/nutrition.tsx`

**Endpoints :** `GET /api/nutrition/recipes/` · `POST /api/nutrition/recipes/` · `GET /api/nutrition/plans/` · `POST /api/nutrition/plans/`  
**Status :** 🔄

| Web | Mobile |
|---|---|
| Deux onglets (Recettes / Plans) | TabView interne ou SegmentedControl |
| Builder de plan sur page séparée | Écran dédié `app/(tabs)/coach/nutrition/builder.tsx` |
| Upload image plan | `expo-image-picker` |

**Adaptations mobile :**
- 🔄 Onglets : `@react-navigation/material-top-tabs` ou custom pills
- ⚠️ Upload image via `expo-image-picker` → base64 ou FormData
- ✅ Calcul totaux macros identique (logique pure JS)
- ✅ Mêmes endpoints

---

### Boutique Coach `/coach/boutique` → `app/(tabs)/coach/shop.tsx`

**Endpoints :** `GET /api/shop/products/` · `POST /api/shop/products/` · `GET /api/shop/categories/` · `POST /api/shop/categories/`  
**Status :** 🔄

| Web | Mobile |
|---|---|
| Grid produits | FlatList 2 colonnes |
| Modale création produit | BottomSheet ou écran modal |
| Création catégorie inline | Écran ou BottomSheet dédié |
| Upload image produit | `expo-image-picker` |

---

### Paramètres Coach `/coach/parametres` → `app/(tabs)/coach/settings.tsx`

**Endpoints :** `GET /api/coach/me/` · `PATCH /api/coach/me/` · `POST /api/auth/change-password/` · `GET /api/google-calendar/status/` · `POST /api/google-calendar/connect/`  
**Status :** 🔄

| Web | Mobile |
|---|---|
| Formulaire une page | ScrollView avec sections |
| Textarea JSON pour offres_tarifs | Champs séparés (abonnement, pack, séance) |
| Modale changement mdp | Écran dédié |
| Google Calendar OAuth | `expo-auth-session` |

**Adaptations mobile :**
- 🔄 Remplacer la textarea JSON offres_tarifs par 3 champs numériques distincts
- ⚠️ Google Calendar → `expo-auth-session` + deep link callback
- ✅ Mêmes validations

---

## 3. ESPACE ATHLÈTE

---

### Dashboard Athlète `/athlete/dashboard` → `app/(tabs)/athlete/index.tsx`

**Endpoints :** `GET /api/athlete/dashboard-stats/` · `GET /api/seances/` · `GET /api/programmes/` · `POST /api/seances/<id>/ratee/` · `POST /api/athlete/performance/record/`  
**Status :** 🔄

| Web | Mobile |
|---|---|
| SessionHeroCard + DailyGoalsWidget + HealthStatsWidget | Même structure en ScrollView vertical |
| WorkoutTrackingModal | Écran plein `app/(tabs)/athlete/workout/[seanceId].tsx` |
| Logique temps réel (setInterval 10s) | Identique |
| Refresh auto 60s | Identique + pull-to-refresh |

**Adaptations mobile :**
- 🔄 WorkoutTrackingModal → écran dédié (une modale fullscreen est trop lourde sur mobile)
- ⚠️ Chronomètre : utiliser `AppState` pour gérer pause/reprise si l'app passe en background
- ⚠️ `Vibration.vibrate()` à la fin du temps de repos (feedback natif)
- ✅ Même logique `checkSessionStatus` (canStart, isMissed, isToday)

---

### Programmes Athlète `/athlete/programmes` → `app/(tabs)/athlete/programmes.tsx`

**Endpoints :** `GET /api/programmes/` · `GET /api/seances/` · `GET /api/seances/<id>/resume/`  
**Status :** 🔄

| Web | Mobile |
|---|---|
| Programme actuel + liste séances | Identique en ScrollView |
| Modale détails séance | BottomSheet ou écran modal |
| Modale résumé séance terminée | BottomSheet résumé |

**Adaptations mobile :**
- ✅ Logique de filtre séances par programme identique
- ✅ Tri par `ordre` identique
- ⚠️ Swipe sur séance → accès rapide (optionnel)

---

### Calendrier Athlète `/athlete/calendrier` → `app/(tabs)/athlete/calendar.tsx`

**Endpoints :** `GET /api/seances/` · `POST /api/inscriptions/reserver/<id>/` · `POST /api/inscriptions/annuler/<id>/`  
**Status :** 🔄

| Web | Mobile |
|---|---|
| Calendrier mensuel custom | `react-native-calendars` CalendarList |
| Toast notification (slide-up) | `react-native` ToastAndroid ou lib custom |
| SeanceDetailsModal | BottomSheet |

**Adaptations mobile :**
- 🔄 Calendrier custom → `react-native-calendars` (marking dots colorés par statut)
- ⚠️ Toast : créer un composant Toast custom (slide-up avec animation) ou utiliser `react-native-toast-message`
- ✅ Mêmes endpoints réservation/annulation

---

### Stats Athlète `/athlete/stats` → `app/(tabs)/athlete/stats.tsx`

**Endpoints :** `GET /api/athlete/stats/` · `GET /api/athlete/integrations/activities/`  
**Status :** 🔄

| Web | Mobile |
|---|---|
| 4 KPI cards grid | ScrollView vertical, 2x2 grid |
| Recharts AreaChart + BarChart | `victory-native` AreaChart + BarChart |

**Adaptations mobile :**
- ⚠️ `victory-native` ou `react-native-chart-kit` obligatoire (Recharts = web only)
- ✅ Logique Strava identique (données cardio séparées des données muscu)

---

### Nutrition Athlète `/athlete/nutrition` → `app/(tabs)/athlete/nutrition.tsx`

**Endpoints :** `GET /api/nutrition/plans/`  
**Status :** ✅

| Web | Mobile |
|---|---|
| Liste plans → détail | FlatList plans → navigation écran détail |
| Image plan via `<img>` | `<Image>` React Native avec fallback |

**Adaptations mobile :**
- ✅ Logique identique (plans achetés = produits commandes PAID)
- 🔄 Navigation liste → `nutrition/[planId].tsx` plutôt que state local

---

### Messages Athlète `/athlete/messages` → `app/(tabs)/athlete/messages.tsx`

**Endpoints :** Identiques à Messages Coach  
**Status :** ⚠️ Même composant partagé, même adaptations  
**Différence :** Contacts limités au coach assigné uniquement

---

### Boutique Athlète `/athlete/boutique` → `app/(tabs)/athlete/shop.tsx`

**Endpoints :** `GET /api/shop/products/` · `GET /api/shop/categories/`  
**Status :** 🔄

| Web | Mobile |
|---|---|
| Filtre catégories horizontal | `ScrollView horizontal` + pills |
| Grid produits | `FlatList` 2 colonnes |
| Toast ajout panier | Toast custom |
| Icône panier header avec badge | Header right icon avec badge |

---

### Panier `/athlete/cart` → `app/(tabs)/athlete/cart.tsx`

**Endpoints :** Aucun (state local `CartContext`)  
**Status :** 🔄

| Web | Mobile |
|---|---|
| Liste articles + récapitulatif sticky | `FlatList` + footer fixe récapitulatif |
| Image produit `<img>` | `<Image>` RN |

**Adaptations mobile :**
- 🔄 Récapitulatif en bas de l'écran (pas de sticky sidebar)
- ✅ Logique panier identique (CartContext → `useState` RN)

---

### Checkout `/athlete/checkout` → `app/(tabs)/athlete/checkout.tsx`

**Endpoints :** `POST /api/shop/create-intent/`  
**Status :** ⚠️ **Intégration Stripe mobile différente**

| Web | Mobile |
|---|---|
| Stripe Elements web (`@stripe/react-stripe-js`) | `@stripe/stripe-react-native` |
| `PaymentElement` web | `PaymentSheet` ou `CardField` natif |

**Adaptations mobile :**
- ⚠️ Remplacer `@stripe/react-stripe-js` par `@stripe/stripe-react-native`
- ⚠️ Utiliser `PaymentSheet` (meilleure UX mobile) ou `CardField`
- ⚠️ Configurer `StripeProvider` dans `_layout.tsx`
- ✅ Même endpoint `POST /api/shop/create-intent/` qui retourne `clientSecret`

---

### Factures `/athlete/factures` → `app/(tabs)/athlete/invoices.tsx`

**Endpoints :** `GET /api/athlete/commandes/`  
**Status :** 🔄

| Web | Mobile |
|---|---|
| `<a href>` téléchargement PDF | `expo-file-system` + `expo-sharing` pour téléchargement PDF |

**Adaptations mobile :**
- ⚠️ Téléchargement PDF : `FileSystem.downloadAsync()` + `Sharing.shareAsync()`
- ✅ Mêmes données commandes

---

### Paramètres Athlète `/athlete/parametres` → `app/(tabs)/athlete/settings.tsx`

**Endpoints :** `GET /api/athlete/me/` · `PATCH /api/athlete/me/` · `GET /api/athlete/integrations/status/` · `POST /api/athlete/integrations/strava/connect/` · `POST /api/athlete/integrations/strava/disconnect/` · `POST /api/athlete/integrations/strava/sync/`  
**Status :** 🔄

| Web | Mobile |
|---|---|
| Formulaire + sections intégrations | ScrollView avec sections |
| Strava OAuth via window.location | `expo-web-browser` + deep link callback |
| Modale changement mdp | Écran dédié |

**Adaptations mobile :**
- ⚠️ Strava OAuth : `WebBrowser.openAuthSessionAsync(authUrl, redirectUrl)` + deep link `athlo://strava/callback`
- ⚠️ Configurer le scheme dans `app.json`
- ✅ Mêmes endpoints intégrations

---

## 4. ESPACE PROSPECT

---

### Dashboard Prospect (Annuaire) `/prospect/dashboard` → `app/(tabs)/prospect/index.tsx`

**Endpoints :** `GET /api/prospects/coachs/`  
**Status :** 🔄

| Web | Mobile |
|---|---|
| Sidebar filtres + grid résultats | BottomSheet filtres + FlatList résultats |
| Géolocalisation `navigator.geolocation` | `expo-location` |
| Dropdown villes | `Picker` ou BottomSheet de sélection |
| Sliders filtre | `@react-native-community/slider` |

**Adaptations mobile :**
- ⚠️ `expo-location` à la place de `navigator.geolocation`
- 🔄 Filtres dans un BottomSheet accessible via bouton "Filtrer"
- ⚠️ Demander permission localisation avec `requestForegroundPermissionsAsync()`
- ✅ Même logique de tri par distance

---

### Checkout Prospect `/prospect/checkout` → `app/(tabs)/prospect/checkout.tsx`

**Endpoints :** `GET /api/prospects/checkout/preview/` · `POST /api/prospects/checkout/pay/`  
**Status :** ⚠️ Même adaptation Stripe que checkout athlète

---

### Payment Success `/prospect/payment/success` → `app/(tabs)/prospect/payment-success.tsx`

**Endpoints :** `GET /api/prospects/checkout/preview/` · `GET /api/prospect/me/` · `POST /api/prospects/checkout/activate-athlete/`  
**Status :** 🔄

| Web | Mobile |
|---|---|
| Modale formulaire profil | Écran dédié avec `KeyboardAvoidingView` + `ScrollView` |

---

### Salles `/prospect/salles` → `app/(tabs)/prospect/salles.tsx`

**Endpoints :** `GET /api/prospects/salles/`  
**Status :** 🔄

- ⚠️ `expo-location` pour géolocalisation
- 🔄 Carte optionnelle avec `react-native-maps`

---

### Devis `/prospect/devis` → `app/(tabs)/prospect/devis.tsx`

**Endpoints :** `POST /api/prospects/devis/` · `GET /api/prospects/devis/`  
**Status :** 🔄

- ⚠️ `KeyboardAvoidingView` + `ScrollView` (formulaire très long)
- ✅ Mêmes champs et validations

---

## 5. FLOW INVITATION

---

### Invite Checkout `/invite/checkout` → `app/(auth)/invite-checkout.tsx`

**Endpoints :** `GET /api/prospects/invitations/checkout/preview/` · `POST /api/prospects/invitations/checkout/pay/`  
**Status :** ⚠️ Reçu via deep link

| Web | Mobile |
|---|---|
| URL query `?token=...` | Deep link `athlo://invite/checkout?token=...` |
| Stripe Elements web | Stripe React Native |

---

### Invite Set Password `/invite/set-password` → `app/(auth)/invite-set-password.tsx`

**Endpoints :** `POST /api/prospects/invitations/set-password/`  
**Status :** 🔄 — même logique, même indicateur force

---

## 6. FEATURES NON MIGRÉES (hors scope mobile)

| Page web | Raison |
|---|---|
| `/admin/*` | Interface admin → web only |
| `/demo` (DemoDashboard public) | Marketing page → web only |
| `/` (Home landing page) | Landing marketing → web only |
| `/strava/callback` | Géré par deep link mobile directement |
| `/auth/google/callback` | Géré par deep link mobile directement |
| Export ICS téléchargement direct | Remplacé par partage URL natif |

---

## 7. STRUCTURE DES DOSSIERS MOBILE CIBLE

```
app/
├── (auth)/
│   ├── login.tsx
│   ├── register.tsx
│   ├── forgot-password.tsx
│   ├── reset-password.tsx
│   ├── invite-checkout.tsx
│   └── invite-set-password.tsx
├── (tabs)/
│   ├── coach/
│   │   ├── _layout.tsx          ← Tab bar coach
│   │   ├── index.tsx            ← Dashboard
│   │   ├── programmes.tsx       ← Liste programmes
│   │   ├── programmes/
│   │   │   └── [id].tsx         ← Détail programme
│   │   ├── exercices.tsx
│   │   ├── calendar.tsx
│   │   ├── analytics.tsx
│   │   ├── messages.tsx
│   │   ├── messages/
│   │   │   └── [conversationId].tsx
│   │   ├── nutrition.tsx
│   │   ├── nutrition/
│   │   │   └── builder.tsx
│   │   ├── shop.tsx
│   │   └── settings.tsx
│   ├── athlete/
│   │   ├── _layout.tsx          ← Tab bar athlète
│   │   ├── index.tsx            ← Dashboard
│   │   ├── programmes.tsx
│   │   ├── calendar.tsx
│   │   ├── stats.tsx
│   │   ├── nutrition.tsx
│   │   ├── nutrition/
│   │   │   └── [planId].tsx
│   │   ├── messages.tsx
│   │   ├── messages/
│   │   │   └── [conversationId].tsx
│   │   ├── shop.tsx
│   │   ├── cart.tsx
│   │   ├── checkout.tsx
│   │   ├── invoices.tsx
│   │   ├── settings.tsx
│   │   └── workout/
│   │       └── [seanceId].tsx   ← WorkoutTracking (ex-modale)
│   └── prospect/
│       ├── _layout.tsx
│       ├── index.tsx            ← Annuaire coachs
│       ├── checkout.tsx
│       ├── payment-success.tsx
│       ├── payment-failed.tsx
│       ├── salles.tsx
│       └── devis.tsx
├── onboarding/
│   ├── step2.tsx
│   └── step3.tsx
└── _layout.tsx                  ← Root layout + AuthContext

lib/
├── api.ts                       ← Client HTTP centralisé
├── auth-api.ts
├── coach-api.ts
├── athlete-api.ts
├── sessions-api.ts
├── programs-api.ts
├── messages-api.ts
├── nutrition-api.ts
├── shop-api.ts
├── prospect-api.ts
├── integrations-api.ts
└── types.ts                     ← Toutes les interfaces TypeScript

hooks/
├── useAuth.ts
├── useDashboard.ts              ← Coach dashboard
├── useAthleteDashboard.ts
├── usePrograms.ts
├── useSessions.ts
├── useMessages.ts
├── useNotifications.ts
├── useShop.ts
├── useNutrition.ts
└── useIntegrations.ts

context/
└── AuthContext.tsx               ← user, token, role, login(), logout()
```

---

## 8. DÉPENDANCES MOBILES À INSTALLER

| Package | Remplace | Usage |
|---|---|---|
| `@react-native-async-storage/async-storage` | `localStorage` | Stockage token JWT |
| `expo-location` | `navigator.geolocation` | Géolocalisation prospect/salles |
| `expo-auth-session` | `window.location` OAuth | Strava + Google Calendar OAuth |
| `expo-web-browser` | `window.open` | OAuth flows |
| `expo-image-picker` | `<input type="file">` | Upload images produits/plans |
| `expo-document-picker` | `<input type="file">` | Pièces jointes messages |
| `expo-file-system` + `expo-sharing` | `<a href download>` | Téléchargement PDF factures |
| `@stripe/stripe-react-native` | `@stripe/react-stripe-js` | Paiement Stripe |
| `react-native-calendars` | FullCalendar | Calendrier coach + athlète |
| `victory-native` | Recharts | Graphiques analytics + stats |
| `@react-native-community/slider` | `<input type="range">` | Filtres prix/distance prospect |
| `react-native-toast-message` | Toast custom web | Notifications toast |
| `@gorhom/bottom-sheet` | Modales web | Formulaires, détails, filtres |

---

## 9. POINTS DE VIGILANCE GLOBAUX

### Token JWT
- Web : `localStorage.getItem('authToken')`
- Mobile : `AsyncStorage.getItem('authToken')` — **asynchrone**, gérer avec `await`

### Navigation
- Web : `useNavigate()` + `router.push('/path')`
- Mobile : `router.push('/path')` Expo Router — attention aux paramètres dynamiques : `router.push({ pathname: '/coach/programmes/[id]', params: { id } })`

### Formulaires
- Web : `<form onSubmit>` natif
- Mobile : **jamais de `<form>`** — utiliser `<View>` + `onPress` sur le bouton submit

### Images
- Web : `<img src={url} />`
- Mobile : `<Image source={{ uri: url }} style={{ width, height }} />` — **dimensions obligatoires**

### Styles
- Web : Tailwind CSS classes
- Mobile : `StyleSheet.create({})` ou NativeWind (Tailwind pour RN) — **recommandé NativeWind** pour conserver la cohérence

### Scroll
- Web : scroll natif du navigateur
- Mobile : tout scroll doit être dans `<ScrollView>` ou `<FlatList>`

### Clavier
- Web : clavier ne déplace pas la page
- Mobile : `<KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>` **obligatoire** sur tous les écrans avec formulaire

### Deep Links
À configurer dans `app.json` :
```json
{
  "expo": {
    "scheme": "athlo",
    "intentFilters": [...]
  }
}
```
Utilisés pour : reset-password, strava/callback, invite/checkout
