export type Role = "coach" | "athlete" | "prospect" | "responsable";

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: Role;
}

// --- Coach ---

export interface OffresTarifs {
  abonnement?: number;
  pack?: number;
  seance?: number;
}

export interface Salle {
  id: number;
  nom: string;
  adresse: string;
  ville: string;
  distance_km?: number | null;
}

export interface CoachProfile {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  telephone: string;
  specialite: string;
  ville: string;
  specialites_tags: string[];
  offres_tarifs: OffresTarifs;
  salles: number[];
  platform_plan: "free" | "premium";
  stripe_account_id: string | null;
  stripe_onboarding_complete: boolean;
}

// --- Athlete ---

export type Genre = "M" | "F" | "O";

export type NiveauActivite =
  | "1.2"
  | "1.375"
  | "1.55"
  | "1.725"
  | "1.9";

export interface AthleteProfile {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  telephone: string;
  poids: number | null;
  taille: number | null;
  age: number | null;
  genre: Genre;
  niveau_activite: NiveauActivite;
  poids_cible: number | null;
  type_entrainement: string;
  notifications_activees?: boolean;
  seances_restantes: number;
  coach?: number | null;
  coach_offres_tarifs?: CoachTarifs;
  coach_stripe_onboarding_complete?: boolean;
  contrat?: {
    id?: number;
    type: "ABONNEMENT" | "PACK" | "UNITE" | null;
    statut?: string;
    valide: boolean;
    date_expiration: string | null;
    seances_restantes: number | null;
    label?: string;
  };
}

export interface StravaStatus {
  connected: boolean;
  athlete_id?: number;
  last_sync?: string | null;
}

export interface IntegrationStatus {
  strava_connected: boolean;
  garmin_connected: boolean;
}

// --- Prospect ---

export interface ProspectProfile {
  id: number;
  email: string;
  prenom: string;
  nom: string;
  role: "prospect";
}

// --- Responsable de Salle ---

export interface ResponsableProfile {
  id: number;
  email: string;
  prenom: string;
  nom: string;
  role: "responsable";
  salle_nom: string;
}

export type AnyProfile = CoachProfile | AthleteProfile | ProspectProfile | ResponsableProfile;

// --- Niveau activité labels ---

export const NIVEAU_ACTIVITE_LABELS: Record<NiveauActivite, string> = {
  "1.2": "Sédentaire (bureau, peu de sport)",
  "1.375": "Légèrement actif (1-3 j/semaine)",
  "1.55": "Modérément actif (3-5 j/semaine)",
  "1.725": "Très actif (6-7 j/semaine)",
  "1.9": "Extrêmement actif (athlète / travail physique)",
};

// --- Coach Dashboard ---

export interface ChartPoint {
  label?: string;
  value?: number;
  // Backend may return these aliases
  day?: string;
  sessions?: number;
}

export interface CoachAnalytics {
  total_athletes: number;
  completion_rate: number;
  total_volume: number;
  chart_data: ChartPoint[];
  period: string;
}

export interface Client {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  telephone: string;
  invitation_status?: "pending" | "paid" | "activated" | "expired" | "cancelled" | null;
}

export interface Seance {
  id: number;
  titre: string;
  jour_prevu: string;
  heure_debut?: string | null;
  heure_fin?: string | null;
  athlete_nom?: string;
  athlete_prenom?: string;
  statut?: string;
}

// --- Athlete Dashboard ---

export type ExerciceCategorie = "FORCE" | "CARDIO" | "SOUPLESSE" | "ALTERO" | "GYM";

export interface SeanceExercice {
  id: number;
  exercice: number;
  exercice_nom: string;
  ordre: number;
  series: number;
  repetitions: number;
  repos_secondes: number;
  notes?: string;
}

export interface SeanceExerciceItem {
  id: number;
  exercice_id: number | null;
  nom: string;
  series: number;
  repetitions: string;
  poids: string | null;
  repos: string;
  ordre: number;
}

export interface SeanceExerciceInput {
  exercice_id: number;
  series: number;
  repetitions: string;
  poids: string;
  repos: string;
  ordre: number;
}

export interface CreateSeancePayload {
  titre: string;
  programme: number;
}

export interface Exercice {
  id: number;
  nom: string;
  description?: string;
  categorie: ExerciceCategorie;
  muscle?: string;
  url_video?: string;
}

export interface SeanceDetail {
  id: number;
  titre: string;
  jour_prevu: string;
  heure_debut: string | null;
  heure_fin: string | null;
  statut: string;
  est_completee?: boolean;
  programme_titre?: string;
  programme?: number;
  description?: string;
  exercices?: SeanceExerciceItem[];
  exercices_details?: SeanceExercice[];
  inscription_id?: number;
  type?: string;
  coach_nom?: string;
}

export interface SeanceResume {
  seance_id: number;
  titre: string;
  date: string;
  duree_minutes?: number;
  exercices_realises: number;
  total_exercices: number;
  volume_total: number;
  notes?: string;
}

export interface ProgrammeDetail extends Programme {
  athlete?: { id: number; prenom: string; nom: string; email: string };
  seances: SeanceDetail[];
}

export interface Programme {
  id: number;
  titre: string;
  description?: string;
  duree_semaines?: number;
  seances_par_semaine?: number;
}

export interface StatsSemaine {
  seances_faites: number;
  seances_total: number;
  streak: number;
  volume_total: number;
}

export interface AthleteDashboardStats {
  prochaine_seance: SeanceDetail | null;
  programme_actuel: Programme | null;
  stats_semaine: StatsSemaine;
}

// --- Client (full detail) ---

export type OfferType = "abonnement" | "pack" | "seance";

export interface ClientDetail {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  telephone: string;
  age: number | null;
  taille: number | null;
  poids: number | null;
  poids_cible: number | null;
  genre: Genre;
  niveau_activite: NiveauActivite;
  type_entrainement: string;
  objectifs_sportifs: string;
  pathologies_blessures: string;
  seances_restantes: number;
  tags: string;
  date_creation: string;
}

export interface CreateClientPayload {
  prenom: string;
  nom: string;
  email: string;
  telephone?: string;
  offer_type: OfferType;
  amount?: number;
}

// --- Marketplace ---

export interface CoachTarifs {
  seance?: number;
  pack?: number;
  abonnement?: number;
}

export interface ProgrammeGratuit {
  id: number;
  titre: string;
  duree: string;
}

export interface CoachCard {
  id: number;
  nom: string;
  prenom: string;
  full_name: string;
  ville: string;
  specialites: string[];
  note: number;
  avis: number;
  tarifs: CoachTarifs;
  image: string | null;
  programmes_gratuits: ProgrammeGratuit[];
}

export interface CoachSearchParams {
  ville?: string;
  specialite?: string;
  prix_max?: number;
  type_offre?: OfferType | "tous";
  note_min?: number;
  lat?: number;
  lng?: number;
  distance_max?: number;
}

// --- Messaging ---

export interface Contact {
  id: number;
  name: string;
  email: string;
  role_label: string;
}

export interface ConversationMember {
  id: number;
  name: string;
  email: string;
  role_label: string;
  is_current_user: boolean;
}

export interface MessageAttachment {
  id: number;
  file_url: string;
  file_name: string;
  is_image: boolean;
}

export interface Message {
  id: number;
  sender: number;
  sender_name: string;
  content: string;
  created_at: string;
  is_own_message: boolean;
  is_read: boolean;
  attachments: MessageAttachment[];
}

export interface Conversation {
  id: number;
  title: string | null;
  conversation_type: "direct" | "group";
  is_group: boolean;
  display_name: string;
  subtitle: string;
  unread_count: number;
  last_message: string;
  last_message_time: string | null;
  updated_at: string;
  is_online: boolean;
  members: ConversationMember[];
  can_manage_group: boolean;
}

export interface CreateConversationPayload {
  title?: string;
  participant_ids: number[];
  type: "direct" | "group";
}

// --- Calendar ---

export type SeanceType = "individuelle" | "collective" | "indisponibilite" | "conge";
export type InscriptionStatut = "CONFIRME" | "ATTENTE" | "ANNULE" | "PRESENT" | "ABSENT";

export interface Inscription {
  id: number;
  client_id: number;
  client_name: string;
  statut: string;
  date_inscription?: string | null;
}

export interface CalendarEvent {
  id: number;
  title: string;
  start: string;
  end: string;
  type: "individuelle" | "collective";
  is_collective: boolean;
  est_completee: boolean;
  capacite_max?: number;
  nombre_inscrits?: number;
  participants?: Inscription[];
}

export interface Indisponibilite {
  id: number;
  titre: string;
  jour_prevu: string;
  heure_debut: string;
  heure_fin: string;
  est_conge: boolean;
}

// --- Nutrition ---

export type RecipeType =
  | "Petit-déjeuner"
  | "Déjeuner"
  | "Dîner"
  | "Collation"
  | "Pre-workout";

export interface Recipe {
  id: number;
  coach: number;
  nom: string;
  type: RecipeType;
  calories: number;
  proteines: number;
  glucides: number;
  lipides: number;
  date_creation: string;
}

export interface CreateRecipePayload {
  nom: string;
  type?: RecipeType;
  calories?: number;
  proteines?: number;
  glucides?: number;
  lipides?: number;
}

export interface NutritionPlan {
  id: number;
  coach: number;
  titre: string;
  description: string;
  prix: string;
  image: string | null;
  recettes: number[];
  produit: number | null;
  date_creation: string;
}

export interface CreatePlanPayload {
  titre: string;
  description: string;
  prix: number;
  recettes: number[];
}

// --- Athlete Stats ---

export interface AthleteVolumePoint {
  day: string;
  volume: number;
}

export interface AthleteMusclePoint {
  name: string;
  value: number;
}

export interface AthleteStatsSummary {
  total_sessions: number;
  total_reps: number;
  total_volume: number;
}

export interface AthletePersonalRecord {
  exercice: string;
  categorie: string;
  best_weight: number;
  best_reps: number;
}

export interface AthleteRecentSession {
  titre: string;
  date: string;
  nb_exercices: number;
  volume_total: number;
}

export interface AthleteStats {
  muscle_distribution: AthleteMusclePoint[];
  personal_records: AthletePersonalRecord[];
  recent_sessions: AthleteRecentSession[];
  summary: AthleteStatsSummary;
}

// --- Integrations & Performance ---

export interface ExternalActivity {
  id: number;
  name: string;
  type: string;
  date: string;
  distance: number;
  duration: number;
  elevation?: number;
}

export interface PerformanceExercice {
  exercice_id: number;
  series_realisees: number;
  reps_realisees: number;
  poids_moyen: number;
}

export interface PerformanceRecord {
  seance_id: number;
  exercices: PerformanceExercice[];
  notes?: string;
}

// --- Shop ---

export interface Category {
  id: number;
  nom: string;
  slug: string;
}

export interface Product {
  id: number;
  nom: string;
  description: string;
  prix: string;
  stock: number;
  image: string | null;
  categorie: number | null;
  categorie_nom?: string;
  type_produit?: "PHYSIQUE" | "NUMERIQUE";
  peut_etre_livre?: boolean;
  coach: number;
  est_actif: boolean;
}

export interface CartItem {
  product: Product;
  quantite: number;
}

export type OrderStatut =
  | "PAID"
  | "EN_ATTENTE"
  | "CONFIRME"
  | "EXPEDIEE"
  | "LIVREE"
  | "ANNULEE";

export interface OrderArticle {
  id: number;
  produit_nom?: string;
  quantite: number;
  prix_unitaire?: string;
}

export interface Order {
  id: number;
  offre_label?: string;
  date_commande: string;
  montant_total: string;
  shippingFee?: number;
  statut: OrderStatut;
  articles: OrderArticle[];
  facture?: { pdf_file?: string | null } | null;
}

// --- Notifications ---

export type CoachNotifType =
  | "INSCRIPTION"
  | "DESINSCRIPTION"
  | "ANNULATION"
  | "MODIFICATION"
  | "INFO"
  | "PAIEMENT";

export type AthleteNotifType = "SEANCE" | "RAPPEL" | "OBJECTIF" | "INFO";

export interface CoachNotification {
  id: number;
  coach: number | null;
  seance: number | null;
  message: string;
  type: CoachNotifType;
  est_lu: boolean;
  date_creation: string;
}

export interface AthleteNotification {
  id: number;
  client: number | null;
  message: string;
  type: AthleteNotifType;
  est_lu: boolean;
  date_creation: string;
}
