# BUGS.md — ATHLO Mobile

Bugs non critiques identifiés lors de la stabilisation Jour 7.
Format: Description / Écran / Priorité

---

## P1 — Bloquant fonctionnel

### BUG-001 · Athlete Programmes — timeline toujours vide
- **Description** : `fetchAthleteProgrammes()` retourne `Programme[]` sans séances. `athlete/programmes.tsx` tente d'accéder à `.seances` via un cast (`Programme & { seances?: SeanceDetail[] }`), qui sera toujours `undefined`. La timeline affiche toujours « Aucune séance dans ce programme ».
- **Écran** : `app/(tabs)/athlete/programmes.tsx`
- **Cause** : `lib/athlete-api.ts` appelle `/api/programmes/` qui retourne des `Programme` (pas des `ProgrammeDetail`). Il faut soit changer l'endpoint pour renvoyer `ProgrammeDetail[]`, soit appeler `fetchProgrammeDetail(id)` pour chaque programme.
- **Fix suggéré** : Changer `fetchAthleteProgrammes` pour retourner `ProgrammeDetail[]` et typer correctement.

---

## P2 — Dégradation visible

### BUG-002 · Athlete Dashboard — filtre de séances en UTC
- **Description** : Dans `athlete/index.tsx`, la prochaine séance est filtrée avec `now.toISOString().split("T")[0]` (date UTC). Pour les utilisateurs en UTC+1 ou plus, cette date peut être celle d'hier entre minuit et l'heure UTC+offset. Des séances du jour peuvent être ignorées.
- **Écran** : `app/(tabs)/athlete/index.tsx` (ligne 328)
- **Fix suggéré** : Remplacer par la même logique locale utilisée ailleurs :
  ```ts
  const todayStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  ```

### BUG-003 · Athlete Settings — flash de formulaire vide
- **Description** : Lors de l'ouverture de l'écran Paramètres athlète (ou coach), les champs sont d'abord vides (état initial) puis remplis après le `useEffect([athlete])`. Sur un profil déjà chargé, ce flash est bref mais visible.
- **Écran** : `app/(tabs)/athlete/settings.tsx`, `app/(tabs)/coach/settings.tsx`
- **Fix suggéré** : Initialiser les états directement depuis le profil si disponible : `useState(athlete?.prenom ?? "")`.

### BUG-004 · Coach Dashboard — skeleton à chaque navigation
- **Description** : `useDashboard()` refetch à chaque fois que le composant monte (retour sur le tab). Il n'y a pas de cache ni de stale-while-revalidate. Le skeleton KPI est visible à chaque navigation vers l'onglet.
- **Écran** : `app/(tabs)/coach/index.tsx`
- **Fix suggéré** : Déplacer `useDashboard` dans un contexte persistant ou ajouter un TTL de 60 secondes avant de re-fetch.

---

## P3 — Mineur / Dette technique

### BUG-005 · Clients — hook surdimensionné
- **Description** : `coach/clients.tsx` utilise `useDashboard()` qui charge analytics + clients + séances, alors que la vue n'a besoin que des clients.
- **Écran** : `app/(tabs)/coach/clients.tsx`
- **Fix suggéré** : Créer un hook `useClients()` ou exposer une fonction `fetchClients()` directement dans le composant.

### BUG-006 · Athlete Programmes — programme affiché = dernier de la liste
- **Description** : Le programme actif est `programmes[programmes.length - 1]`, soit le dernier retourné par l'API. Si l'API retourne les programmes par date de création ascendante, c'est correct. Sinon, le mauvais programme peut être affiché.
- **Écran** : `app/(tabs)/athlete/programmes.tsx` (ligne 230)
- **Fix suggéré** : Trier par `id` décroissant ou laisser le backend exposer un champ `is_actif`.

### BUG-007 · Messages (coach & athlete) — écrans placeholder sans état empty explicite
- **Description** : Les écrans `messages.tsx` affichent juste « À venir » sans composant empty-state standardisé. Pas de CTA ni d'icône.
- **Écran** : `app/(tabs)/coach/messages.tsx`, `app/(tabs)/athlete/messages.tsx`
- **Fix suggéré** : Ajouter un empty-state avec icône + texte descriptif (Jour 8 — Messagerie).

### BUG-008 · Stats athlète — écran placeholder
- **Description** : L'écran stats affiche uniquement « À venir ».
- **Écran** : `app/(tabs)/athlete/stats.tsx`
- **Fix suggéré** : À implémenter en Jour 8 ou 9.

### BUG-009 · `workout/[seanceId]` inexistant
- **Description** : Le bouton « COMMENCER LA SÉANCE » dans `athlete/index.tsx` navigue vers `/(tabs)/athlete/workout/${seance.id}` qui n'existe pas. La navigation sera silencieusement ignorée ou plantera.
- **Écran** : `app/(tabs)/athlete/index.tsx` (ligne 178)
- **Fix suggéré** : Créer `app/(tabs)/athlete/workout/[seanceId].tsx` (Jour 8).
