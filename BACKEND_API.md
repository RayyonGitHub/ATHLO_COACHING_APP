# BACKEND_API.md — Documentation API Django REST ATHLO
> Générée depuis le code source réel (`views.py`, `views_auth.py`, `views_messages.py`, `views_shop.py`, `views_nutrition.py`, `views_prospect.py`, `views_stripe.py`, `urls.py`)

**Stack :** Django REST Framework · Simple JWT · SQLite  
**Base URL :** `http://localhost:8000/api/`  
**Auth :** `Authorization: Bearer <access_token>`  
**Rôles détectés automatiquement à la connexion :**
- `coach` → possède `user.coach_profile`
- `athlete` → possède `user.client_profile`
- `prospect` → aucun profil lié

---

## AUTHENTIFICATION

---

### `POST /api/auth/register/`
**Auth :** Publique  
**Body :**
```json
{ "email": "string", "password": "string", "fullName": "string", "role": "coach|prospect" }
```
**Réponse 201 :**
```json
{ "message": "Inscription réussie", "user": { "id": 1, "email": "...", "name": "...", "role": "coach" } }
```
**Réponse 400 :** `{ "message": "Email et mot de passe requis" }` ou `"Un compte avec cet email existe déjà"`  
**Comportement :**
- Crée un `User` Django (`username = email`)
- Si `role = "coach"` → crée aussi un objet `Coach` lié
- Le rôle `athlete` ne peut **pas** être créé ici — il est généré via invitation coach ou activation prospect

---

### `POST /api/auth/login/`
**Auth :** Publique  
**Body :**
```json
{ "email": "string", "password": "string" }
```
**Réponse 200 :**
```json
{
  "token": "<access_jwt>",
  "refresh": "<refresh_jwt>",
  "user": { "id": 1, "email": "...", "name": "Prénom Nom", "role": "coach|athlete|prospect" }
}
```
**Réponse 401 :** `{ "message": "Email ou mot de passe incorrect" }`  
**Détection du rôle :** `coach_profile` → `"coach"` · `client_profile` → `"athlete"` · sinon → `"prospect"`

---

### `POST /api/auth/token/refresh/`
**Auth :** Publique  
**Body :** `{ "refresh": "<refresh_token>" }`  
**Réponse 200 :** `{ "access": "<nouveau_access_token>" }`  
**Usage :** Appeler automatiquement côté client quand une requête retourne `401`

---

### `POST /api/auth/forgot-password/`
**Auth :** Publique  
**Body :** `{ "email": "string" }`  
**Réponse 200 :** Message générique (ne révèle pas si l'email existe ou non)  
**Comportement :** Si l'email existe → envoie un email avec le lien `FRONTEND_URL/reset-password?uid=<uid_b64>&token=<token>`

---

### `POST /api/auth/reset-password/`
**Auth :** Publique  
**Body :**
```json
{ "uid": "string", "token": "string", "new_password": "string", "confirm_password": "string" }
```
**Réponse 200 :** `{ "message": "Mot de passe réinitialisé avec succès." }`  
**Réponse 400 :** Lien invalide/expiré · mots de passe différents · mot de passe trop faible (validation Django)

---

### `POST /api/auth/change-password/`
**Auth :** Oui  
**Body :** `{ "old_password": "string", "new_password": "string" }`  
**Réponse 200 :** `{ "message": "Mot de passe modifié avec succès !" }`  
**Réponse 400 :** Ancien mot de passe incorrect · moins de 8 caractères

---

## PROFILS UTILISATEURS

---

### `GET /api/coach/me/`
**Auth :** Oui  
**Réponse 200 :**
```json
{
  "id": 1,
  "prenom": "Jean",
  "nom": "Dupont",
  "email": "jean@athlo.com",
  "specialite": "Musculation",
  "ville": "Paris",
  "specialites_tags": ["HIIT", "Nutrition"],
  "offres_tarifs": { "seance": 60, "pack": 500, "abonnement": 150 },
  "telephone": "0600000000"
}
```
**Note :** Crée le profil Coach si inexistant (`get_or_create`)

---

### `PATCH /api/coach/me/`
**Auth :** Oui (coach)  
**Body (partiel) :** `prenom` · `nom` · `email` · `telephone` · `specialite` · `ville` · `specialites_tags` · `offres_tarifs`  
**Réponse 200 :** Profil mis à jour  
**Comportement :** Met à jour `User.first_name/last_name/email` **et** `Coach.specialite/ville/...` en même temps

---

### `GET /api/athlete/me/`
**Auth :** Oui (athlete)  
**Réponse 200 :** Tous les champs `Client` :
```json
{
  "id": 1, "prenom": "Marie", "nom": "Martin", "email": "...",
  "poids": 65.0, "taille": 168, "age": 28, "genre": "F",
  "niveau_activite": "1.55", "poids_cible": 60.0,
  "type_entrainement": "Musculation", "notifications_activees": true,
  "seances_restantes": 8, "coach": 2
}
```

### `PATCH /api/athlete/me/`
**Auth :** Oui (athlete)  
**Body (partiel) :** N'importe quel champ `Client`  
**Réponse 200 :** Profil mis à jour

---

### `GET /api/prospect/me/`
**Auth :** Oui  
**Réponse 200 :**
```json
{ "id": 1, "email": "...", "prenom": "Paul", "nom": "Martin", "role": "prospect" }
```

### `PATCH /api/prospect/me/`
**Auth :** Oui  
**Comportement :** Met à jour `User` + crée/met à jour un `Client` — utilisé pour compléter le profil après paiement  
**Réponse 200 :** `{ "message": "Profil complété avec succès", "athlete": {...}, "role": "athlete" }`

---

## CLIENTS (gestion coach)

---

### `GET /api/clients/`
**Auth :** Oui (coach)  
**Réponse 200 :** Liste des clients du coach connecté uniquement  
**Champs :** `id` · `prenom` · `nom` · `email` · `telephone` · `coach` · `user` · `seances_restantes` · ...

### `POST /api/clients/`
**Auth :** Oui (coach)  
**Body :**
```json
{
  "prenom": "Alice", "nom": "Durand", "email": "alice@mail.com",
  "telephone": "0611223344", "offer_type": "abonnement|pack|seance"
}
```
**Réponse 201 :** Client créé  
**Comportement (transactionnel) :**
1. Crée un `User` avec mot de passe inutilisable
2. Crée le `Client` lié au coach
3. Détermine le montant selon `offer_type` (depuis `coach.offres_tarifs`)
4. Crée une `ClientInvitation` avec token UUID · expiration 7 jours
5. Envoie email à l'athlète avec lien `FRONTEND_URL/invite/checkout?token=<uuid>`
6. Crée une `Notification` coach de type `INFO`

### `GET /api/clients/<id>/`
**Auth :** Oui (coach)  

### `PATCH /api/clients/<id>/`
**Auth :** Oui (coach)  

### `DELETE /api/clients/<id>/`
**Auth :** Oui (coach)  

---

## EXERCICES

---

### `GET /api/exercices/`
**Auth :** Optionnelle (IsAuthenticatedOrReadOnly)  
**Query params :** `?categorie=FORCE|CARDIO|SOUPLESSE|ALTERO|GYM`  
**Réponse 200 :**
```json
[{ "id": 1, "nom": "Squat", "description": "...", "categorie": "FORCE", "muscle_principal": "Quadriceps", "video_url": "https://youtube.com/..." }]
```

### `POST /api/exercices/`
**Auth :** Oui (coach)  
**Body :** `nom` · `description` · `categorie` · `muscle_principal` · `video_url`  
**Note :** `nom` est unique en base — erreur 400 si doublon

### `PATCH /api/exercices/<id>/`
**Auth :** Oui  

### `DELETE /api/exercices/<id>/`
**Auth :** Oui  

---

## PROGRAMMES

---

### `GET /api/programmes/`
**Auth :** Oui  
**Réponse Coach :** Programmes dont `coach = user.coach_profile`  
**Réponse Athlète :** Programmes dont `athlete = user.client_profile`  
**Champs :** `id` · `titre` · `description` · `coach` · `athlete` · `date_debut` · `date_fin` · `date_creation` · `seances` (liste d'IDs)

### `POST /api/programmes/`
**Auth :** Oui (coach)  
**Body :** `{ "titre": "...", "description": "...", "athlete": <client_id_or_null> }`  
**Comportement :** Si un athlète est assigné → crée une `NotificationAthlete` "Nouveau programme : ..."

### `GET /api/programmes/<id>/`
**Auth :** Oui  
**Réponse :** Programme + liste des séances imbriquées

### `PATCH /api/programmes/<id>/`
**Auth :** Oui (coach)  

### `DELETE /api/programmes/<id>/`
**Auth :** Oui (coach)  

---

## SÉANCES

---

### `GET /api/seances/`
**Auth :** Oui  
**Réponse Coach :** Toutes les séances créées par le coach (directes + via programmes)  
**Réponse Athlète :** Séances filtrées ainsi :
- Séances de ses propres programmes
- Séances auxquelles il est inscrit (statut CONFIRME)
- Séances collectives de son coach
- Séances individuelles sans inscriptions ni programme de son coach

**Champs :**
```json
{
  "id": 1, "titre": "Séance muscu", "programme": 3, "coach": 1,
  "jour_prevu": "2025-06-15", "heure_debut": "10:00:00", "heure_fin": "11:00:00",
  "ordre": 1, "est_collective": false, "capacite_max": 1,
  "est_completee": false, "commentaire_coach": "",
  "exercices_details": [...]
}
```

### `POST /api/seances/`
**Auth :** Oui (coach)  
**Body :**
```json
{
  "titre": "Séance force", "programme": 3,
  "jour_prevu": "2025-06-15", "heure_debut": "10:00", "heure_fin": "11:00",
  "est_collective": false, "capacite_max": 1,
  "exercices": [
    { "exercice_id": 1, "series": 4, "repetitions": "10", "poids": "80kg", "repos": "90s", "ordre": 1 }
  ]
}
```
**Comportement :**
- Crée la séance + les `SeanceExercice` en cascade
- Si programme avec athlète → crée `NotificationAthlete` "Nouvelle séance : ..."

### `GET /api/seances/<id>/`
**Auth :** Oui  
**Réponse :** Détail complet avec `exercices_details` (chaque objet contient les infos de l'exercice)

### `PATCH /api/seances/<id>/`
**Auth :** Oui (coach)  
**Body (partiel) :** N'importe quel champ + optionnellement `"exercices": [...]` pour remplacer tous les exercices  
**Comportement :**
- Si `jour_prevu`/`heure_debut`/`heure_fin` changent → `NotificationAthlete` "Modification : ..."
- Si `est_completee` passe à `true` → `Notification` coach "Séance marquée comme terminée"

### `DELETE /api/seances/<id>/`
**Auth :** Oui (coach)  
**Comportement :**
- Supprime toutes les inscriptions liées
- `NotificationAthlete` "Suppression : séance annulée"
- `Notification` coach "Séance supprimée de l'agenda"

---

### `GET /api/seances/<id>/resume/`
**Auth :** Oui (athlete uniquement)  
**Réponse 200 :**
```json
{
  "titre_seance": "Séance force",
  "date": "15/06/2025",
  "exercices": [
    { "exercice": "Squat", "series": 4, "reps": 10, "poids": "80kg", "volume_exercice": 3200 }
  ],
  "volume_total": 8500,
  "ressenti": 4,
  "notes": "Bonne séance"
}
```
**Note :** Calcule le volume par exercice (`poids × reps × series`) et le volume total

---

## INSCRIPTIONS (réservations athlète)

---

### `POST /api/inscriptions/reserver/<seance_id>/`
**Auth :** Oui (athlete)  
**Réponse 201 :**
```json
{ "message": "Inscription confirmée avec succès !", "statut": "CONFIRME", "inscription_id": 42 }
```
ou
```json
{ "message": "La séance est pleine. Vous êtes sur liste d'attente.", "statut": "ATTENTE", "inscription_id": 43 }
```
**Réponse 400 :** Déjà inscrit · déjà en attente  
**Comportement :**
- Vérifie `inscrits_confirmes < capacite_max` → statut `CONFIRME` sinon `ATTENTE`
- Crée `Notification` coach de type `INSCRIPTION` ou `INFO` (liste d'attente)

---

### `DELETE /api/inscriptions/annuler/<inscription_id>/`
**Auth :** Oui (athlete — doit être le propriétaire de l'inscription)  
**Réponse 204**  
**Comportement (atomique) :**
- Supprime l'inscription
- Si l'inscription annulée était `CONFIRME` → promeut le premier `ATTENTE` en `CONFIRME`

---

### `DELETE /api/inscriptions/<inscription_id>/`
**Auth :** Oui (coach)  
**Réponse 204**  
**Comportement :** Supprime le participant + crée `Notification` coach "Désinscription"

---

### `PATCH /api/inscriptions/<inscription_id>/status/`
**Auth :** Oui (coach)  
**Body :** `{ "statut": "CONFIRME|ATTENTE|ABSENT" }`  
**Réponse 200 :** `{ "status": "ok" }`  
**Comportement :** Si `ATTENTE → CONFIRME` → crée `Notification` coach "Promu de la liste d'attente"

---

## INDISPONIBILITÉS

---

### `GET /api/indisponibilites/`
**Auth :** Oui (coach)  
**Réponse 200 :**
```json
[{ "id": 1, "titre": "Vacances", "jour_prevu": "2025-07-01", "heure_debut": "00:00:00", "heure_fin": "23:59:00", "est_conge": true, "coach": 1 }]
```

### `POST /api/indisponibilites/`
**Auth :** Oui (coach)  
**Body :** `titre` · `jour_prevu` · `heure_debut` · `heure_fin` · `est_conge` (bool)  
**`est_conge: true`** = congé · **`est_conge: false`** = indisponibilité ponctuelle

### `PATCH /api/indisponibilites/<id>/`
**Auth :** Oui (coach)  
**Comportement :** Si les horaires changent → `Notification` coach "Horaire modifié"

### `DELETE /api/indisponibilites/<id>/`
**Auth :** Oui (coach)  

---

## CALENDRIER

---

### `GET /api/calendar/coach/<coach_id>/`
**Auth :** Oui  
**Réponse 200 :** Format FullCalendar :
```json
[{
  "id": 1, "db_id": 1, "title": "Séance muscu",
  "start": "2025-06-15T10:00", "end": "2025-06-15T11:00",
  "client_name": "Marie Martin",
  "is_collective": false, "est_collective": false,
  "completed": false, "est_completee": false,
  "capacite_max": 1, "nombre_inscrits": 1,
  "type": "individuelle",
  "participants": [
    { "id": 5, "client_id": 3, "client_name": "Marie Martin", "statut": "CONFIRME", "date_inscription": "2025-06-10" }
  ]
}]
```
**Note :** Pour les séances collectives, `client_name` liste tous les inscrits séparés par virgule

---

### `GET /api/calendar/export/<coach_id>/`
**Auth :** Publique  
**Réponse :** Fichier `.ics` (iCal) téléchargeable contenant séances + indisponibilités  
**Header :** `Content-Disposition: attachment; filename="athlo_agenda_<id>.ics"`

### `GET /api/calendar/export/athlete/<athlete_id>/`
**Auth :** Oui (doit être le propriétaire)  
**Réponse :** Fichier `.ics` des séances confirmées de l'athlète

---

## DASHBOARD & STATISTIQUES

---

### `GET /api/coach/analytics/`
**Auth :** Oui (coach)  
**Réponse 200 :**
```json
{
  "total_athletes": 12,
  "completion_rate": 85.5,
  "total_volume": 2400.00,
  "chart_data": [
    { "name": "Lun", "value": 3 }, { "name": "Mar", "value": 2 }, ...
  ],
  "period": "7 derniers jours"
}
```
**Note :** `total_volume` = CA réel des commandes payées · `completion_rate` = % séances complétées

---

### `GET /api/athlete/dashboard-stats/`
**Auth :** Oui (athlete)  
**Réponse 200 :**
```json
{
  "prenom": "Marie",
  "prochaine_seance": { <SeanceSerializer complet> },
  "programme_actuel": {
    "titre": "Programme Force 8 semaines",
    "semaine_actuelle": 3,
    "semaine_totale": 8,
    "progression": 37
  },
  "stats_sante": {
    "pas": 8420,
    "calories": 375,
    "calories_max": 2400,
    "completion_jour": 16,
    "recuperation": 82,
    "hydratation": 1.8
  }
}
```
**Comportement :**
- Marque automatiquement en `ABSENT` les séances dont l'heure de fin est dépassée
- `pas` et `recuperation` sont **semi-aléatoires** (seed = `athlete.id + date`)
- `calories` calculées depuis les performances du jour (`series_realisees × 25`)

---

### `GET /api/athlete/stats/`
**Auth :** Oui (athlete)  
**Réponse 200 :**
```json
{
  "volume_history": [
    { "day": "Mon", "volume": 4800 }, { "day": "Wed", "volume": 6200 }
  ],
  "muscle_distribution": [
    { "name": "FORCE", "value": 240 }, { "name": "CARDIO", "value": 80 }
  ],
  "summary": {
    "total_sessions": 18,
    "total_reps": 2340,
    "total_volume": 145800
  }
}
```
**Calcul volume :** `poids_utilise × reps_realisees × series_realisees` par Performance

---

### `GET /api/demo/stats/`
**Auth :** Publique  
**Réponse 200 :**
```json
{ "utilisateurs_actifs": 127, "programmes_crees": 450, "total_exercices": 38, "total_coachs": 3 }
```

---

## TRACKING DE PERFORMANCE

---

### `POST /api/athlete/performance/record/`
**Auth :** Oui (athlete)  
**Body :**
```json
{
  "seance_exercice": <seance_exercice_id>,
  "series_realisees": 4,
  "reps_realisees": 10,
  "poids_utilise": 80.0,
  "notes_athlete": "Bonne forme"
}
```
**Réponse 201 :** Performance enregistrée  
**Note :** `client` est injecté automatiquement depuis `request.user.client_profile`

---

### `POST /api/seances/<seance_id>/ratee/`
**Auth :** Oui (athlete)  
**Réponse 200 :** `{ "message": "Séance marquée comme ratée et terminée." }`  
**Comportement :**
1. Passe l'inscription de l'athlète en statut `ABSENT`
2. Force `seance.est_completee = True`

---

## NOTIFICATIONS

---

### `GET /api/notifications/`
**Auth :** Oui (coach)  
**Réponse 200 :**
```json
[{
  "id": 1, "message": "Marie s'est inscrite à la séance Cardio du 15/06",
  "type": "INSCRIPTION", "seance": 5,
  "est_lu": false, "date_creation": "2025-06-10T14:32:00"
}]
```
**Types :** `INFO` · `INSCRIPTION` · `DESINSCRIPTION` · `MODIFICATION` · `ANNULATION` · `PAIEMENT`

### `PATCH /api/notifications/<id>/`
**Auth :** Oui (coach)  
**Usage :** Marquer une notification comme lue (`{ "est_lu": true }`)

### `POST /api/notifications/marquer_tout_lu/`
**Auth :** Oui (coach)  
**Réponse 200 :** `{ "status": "Toutes les notifications ont été marquées comme lues", "count": 5 }`

---

### `GET /api/notifications-athlete/`
**Auth :** Oui (athlete)  
**Réponse 200 :**
```json
[{
  "id": 1, "message": "Nouveau programme : Force 8 semaines",
  "type": "SEANCE", "est_lu": false, "date_creation": "2025-06-08T09:00:00"
}]
```
**Types athlete :** `SEANCE` · `INFO`

### `POST /api/notifications-athlete/marquer_tout_lu/`
**Auth :** Oui (athlete)  

---

## MESSAGERIE

---

### `GET /api/messages/contacts/`
**Auth :** Oui (coach ou athlete)  
**Réponse 200 :** Liste des contacts autorisés :
```json
[{ "id": 5, "first_name": "Marie", "last_name": "Martin", "email": "marie@..." }]
```
**Règle d'accès :**
- Coach → ses clients (ayant un `User` lié)
- Athlète → son coach uniquement
- Prospect → accès refusé (403)

---

### `GET /api/messages/conversations/`
**Auth :** Oui  
**Réponse 200 :**
```json
[{
  "id": 1, "title": "", "conversation_type": "direct",
  "participants": [...],
  "last_message": { "content": "À demain !", "sender_name": "Marie", "created_at": "..." },
  "unread_count": 2
}]
```

### `POST /api/messages/conversations/`
**Auth :** Oui  
**Body :**
```json
{ "type": "direct|group", "title": "Groupe coaching", "participant_ids": [5, 8] }
```
**Réponse 201 :** Conversation créée avec les participants  
**Note :** L'initiateur est automatiquement ajouté comme participant

---

### `GET /api/messages/conversations/<id>/`
**Auth :** Oui (participant uniquement)  
**Réponse 200 :** Détail conversation + participants

### `PATCH /api/messages/conversations/<id>/`
**Auth :** Oui (participant)  
**Body :** `{ "title": "Nouveau nom" }` — renommer une conversation groupe

---

### `GET /api/messages/conversations/<id>/messages/`
**Auth :** Oui (participant)  
**Réponse 200 :**
```json
[{
  "id": 12, "sender": { "id": 5, "name": "Marie Martin" },
  "content": "Bonjour coach !",
  "attachments": [{ "file": "/media/...", "original_name": "photo.jpg" }],
  "created_at": "2025-06-10T14:32:00"
}]
```

### `POST /api/messages/conversations/<id>/messages/`
**Auth :** Oui (participant)  
**Body :** `multipart/form-data` — `content` (texte) + fichiers joints optionnels  
**Réponse 201 :** Message envoyé  
**Note :** `content` peut être vide si des pièces jointes sont présentes

---

### `POST /api/messages/conversations/<id>/read/`
**Auth :** Oui (participant)  
**Comportement :** Met à jour `ConversationParticipant.last_read_at = now()`  
**Réponse 200**

---

### `POST /api/messages/conversations/<id>/members/`
**Auth :** Oui (participant, groupe uniquement)  
**Body :** `{ "user_ids": [8, 12] }`  
**Comportement :** Ajoute les utilisateurs comme participants si contact autorisé

### `DELETE /api/messages/conversations/<id>/members/<user_id>/`
**Auth :** Oui  
**Comportement :** Retire le membre de la conversation

---

## BOUTIQUE

---

### `GET /api/shop/products/`
**Auth :** Oui  
**Réponse Coach :** Ses propres produits (actifs + inactifs)  
**Réponse Athlète :** Tous les produits `est_actif = True`  
**Champs :**
```json
{
  "id": 1, "nom": "Bande de résistance", "description": "...",
  "prix": "24.99", "stock": 50, "image": "/media/products/...",
  "categorie": 2, "type_produit": "PHYSIQUE",
  "est_actif": true, "peut_etre_livre": true, "peut_etre_retire": true,
  "coach": 1
}
```

### `POST /api/shop/products/`
**Auth :** Oui (coach)  
**Body :** `multipart/form-data` — `nom` · `description` · `prix` · `stock` · `image` · `categorie` · `type_produit`

### `PATCH /api/shop/products/<id>/`
**Auth :** Oui (coach)  

### `DELETE /api/shop/products/<id>/`
**Auth :** Oui (coach)  

---

### `GET /api/shop/categories/`
**Auth :** Oui  
**Réponse 200 :** `[{ "id": 1, "nom": "Équipement", "slug": "equipement" }]`

### `POST /api/shop/categories/`
**Auth :** Oui  
**Body :** `{ "nom": "Compléments", "slug": "complements" }`  
**Note :** Le slug doit être unique

---

### `POST /api/shop/create-intent/`
**Auth :** Oui (athlete uniquement)  
**Body :**
```json
{ "items": [{ "id": 3, "quantite": 2 }, { "id": 7, "quantite": 1 }] }
```
**Réponse 200 :** `{ "client_secret": "pi_xxx_secret_xxx" }`  
**Comportement (atomique) :**
1. Récupère le coach depuis le premier produit du panier
2. Crée une `Commande` statut `PENDING` avec le coach lié
3. Crée les `LigneCommande`
4. Calcule le total en centimes
5. Crée un `PaymentIntent` Stripe
6. Retourne le `client_secret` pour `stripe.confirmPayment()` côté client

---

### `POST /api/shop/orders/`
**Auth :** Oui (athlete)  
**Body :**
```json
{
  "adresse_livraison": "12 rue de la Paix, 75001 Paris",
  "total": 74.97,
  "lignes": [
    { "produit_id": 3, "quantite": 2, "prix_unitaire": 24.99 },
    { "produit_id": 7, "quantite": 1, "prix_unitaire": 24.99 }
  ]
}
```
**Réponse 201 :** `{ "message": "Commande créée avec succès", "id": 15 }`

---

### `GET /api/athlete/commandes/`
**Auth :** Oui (athlete)  
**Réponse 200 :**
```json
[{
  "id": 15, "offre_label": "Achat Boutique",
  "date_commande": "2025-06-10T14:00:00",
  "montant_ttc": 74.97, "status": "PAID",
  "facture": { "pdf_file": "/media/factures/facture_15.pdf" },
  "lignes": [...]
}]
```

---

## NUTRITION

---

### `GET /api/nutrition/recipes/`
**Auth :** Oui (coach uniquement)  
**Réponse 200 :**
```json
[{
  "id": 1, "nom": "Bowl protéiné", "type": "Déjeuner",
  "calories": 450, "proteines": 40, "glucides": 35, "lipides": 12,
  "coach": 1
}]
```

### `POST /api/nutrition/recipes/`
**Auth :** Oui (coach)  
**Body :** `nom` · `type` · `calories` · `proteines` · `glucides` · `lipides`  
**Types :** `Petit-déjeuner` · `Déjeuner` · `Dîner` · `Collation` · `Pre-workout`

### `PATCH /api/nutrition/recipes/<id>/`
**Auth :** Oui (coach)  

### `DELETE /api/nutrition/recipes/<id>/`
**Auth :** Oui (coach)  

---

### `GET /api/nutrition/plans/`
**Auth :** Oui  
**Réponse Coach :** Ses plans nutritionnels  
**Réponse Athlète :** Plans dont le produit lié a été acheté (commandes `status = 'PAID'`)  
**Champs :**
```json
[{
  "id": 1, "titre": "Plan prise de masse", "description": "...",
  "prix": 39.99, "image": "/media/plans/...",
  "recettes": [1, 2, 5],
  "coach": 1
}]
```

### `POST /api/nutrition/plans/`
**Auth :** Oui (coach)  
**Body :** `multipart/form-data` — `titre` · `description` · `prix` · `recettes` (liste d'IDs) · `image`  
**Comportement (automatique) :**
1. Crée ou récupère la catégorie `"Nutrition"` (slug: `"nutrition"`)
2. Crée un `Produit` boutique avec nom = titre du plan, prix = prix saisi
3. Crée le `PlanNutrition