export type ProfileRole = "coach" | "athlete" | "prospect";

export interface BaseProfile {
  id: string | number;
  email: string;
  role: ProfileRole;
  first_name: string;
  last_name: string;
  avatar: string | null;
  city: string | null;
  phone: string | null;
  bio: string | null;
}

export interface CoachProfile extends BaseProfile {
  role: "coach";
  specialties: string[];
  clients_count: number | null;
  rating: number | null;
}

export interface AthleteProfile extends BaseProfile {
  role: "athlete";
  coach_id: string | number | null;
  level: string | null;
  goals: string[];
}

export interface ProspectProfile extends BaseProfile {
  role: "prospect";
  objective: string | null;
  onboarding_completed: boolean;
}

export type UserProfile = CoachProfile | AthleteProfile | ProspectProfile;

export type ProspectOfferType = "seance" | "pack" | "abonnement";

export interface PublicCoach {
  id: string | number;
  nom?: string | null;
  prenom?: string | null;
  full_name?: string | null;
  ville?: string | null;
  specialites?: string[];
  note?: number | null;
  avis?: number | null;
  tarifs?: Partial<Record<ProspectOfferType, number>>;
  programmes_gratuits?: Array<{
    id: string | number;
    titre?: string | null;
    duree?: string | null;
  }>;
  image?: string | null;
}

export interface ProspectCheckoutSession {
  client_secret?: string | null;
  checkout_token: string;
  coach: PublicCoach;
  offer: {
    type: ProspectOfferType;
    label: string;
    price: number;
  };
}

export interface ProspectActivationPayload {
  checkout_token: string;
  prenom: string;
  nom: string;
  telephone?: string;
  age?: number | null;
  taille?: number | null;
  poids?: number | null;
  genre?: "M" | "F" | "O";
  niveau_activite?: "1.2" | "1.375" | "1.55" | "1.725" | "1.9";
  poids_cible?: number | null;
  type_entrainement?: string;
  objectifs_sportifs?: string;
  pathologies_blessures?: string;
  consentement_rgpd?: boolean;
}

export interface ProspectActivationResponse {
  message: string;
  token?: string;
  refresh?: string;
  user?: {
    id: string | number;
    email: string;
    name: string;
    role: "athlete";
  };
  athlete?: {
    id: string | number;
    coach_id: string | number;
  };
}

export interface CoachAnalytics {
  active_clients_count?: number | null;
  clients_count?: number | null;
  sessions_today_count?: number | null;
  seances_today_count?: number | null;
  monthly_revenue?: number | null;
  revenue?: number | null;
  completion_rate?: number | null;
  notifications?: string[];
}

export interface Client {
  id: string | number;
  first_name?: string | null;
  last_name?: string | null;
  name?: string | null;
  email?: string | null;
  status?: string | null;
  plan?: string | null;
  progress?: number | null;
}

export interface Seance {
  id: string | number;
  title?: string | null;
  name?: string | null;
  titre?: string | null;
  starts_at?: string | null;
  start_time?: string | null;
  start?: string | null;
  date?: string | null;
  jour_prevu?: string | null;
  heure_debut?: string | null;
  heure_fin?: string | null;
  duration_minutes?: number | null;
  duration?: string | null;
  status?: string | null;
  est_completee?: boolean | null;
  est_collective?: boolean | null;
  nombre_inscrits?: number | null;
  places_restantes?: number | null;
  est_inscrit?: boolean | null;
  mon_statut?: string | null;
  participants?: Array<{
    id: string | number;
    client_id?: string | number | null;
    client_name?: string | null;
    statut?: string | null;
  }>;
  client?: Client | null;
  athlete?: Client | null;
  client_name?: string | null;
  coach?: Client | null;
  coach_name?: string | null;
  programme?: Programme | null;
}

export interface SeanceDetail extends Seance {
  description?: string | null;
  location?: string | null;
  exercices?: Exercice[];
  exercises?: Exercice[];
}

export interface Indisponibilite {
  id: string | number;
  title?: string | null;
  titre?: string | null;
  reason?: string | null;
  starts_at?: string | null;
  start_time?: string | null;
  ends_at?: string | null;
  end_time?: string | null;
  date?: string | null;
  jour_prevu?: string | null;
  heure_debut?: string | null;
  heure_fin?: string | null;
  est_conge?: boolean | null;
}

export interface AthleteDashboardStats {
  sessions_this_week?: number | null;
  seances_this_week?: number | null;
  calories?: number | null;
  calories_burned?: number | null;
  current_weight?: number | null;
  weight?: number | null;
  streak_days?: number | null;
  programme_progress?: number | null;
}

export interface AthleteStats {
  sessions_total?: number | null;
  sessions_this_week?: number | null;
  calories?: number | null;
  calories_burned?: number | null;
  current_weight?: number | null;
  weight?: number | null;
  personal_records?: number | null;
}

export interface Programme {
  id: string | number;
  title?: string | null;
  name?: string | null;
  description?: string | null;
  coach_name?: string | null;
  duration?: string | null;
  duration_weeks?: number | null;
  weeks?: number | null;
  level?: string | null;
  sessions_count?: number | null;
  seances_count?: number | null;
  progress?: number | null;
  completion_percentage?: number | null;
  completed_percentage?: number | null;
  is_current?: boolean | null;
  status?: string | null;
}

export interface Exercice {
  id: string | number;
  name?: string | null;
  title?: string | null;
  description?: string | null;
  muscle?: string | null;
  muscle_group?: string | null;
}

export interface SeanceProgramme {
  id: string | number;
  title?: string | null;
  name?: string | null;
  description?: string | null;
  order?: number | null;
  duration_minutes?: number | null;
  exercices?: Exercice[];
  exercises?: Exercice[];
  exercise_prescriptions?: Array<{
    id?: string | number;
    exercice?: Exercice | null;
    exercise?: Exercice | null;
    sets?: number | string | null;
    series?: number | string | null;
    reps?: number | string | null;
    repetitions?: number | string | null;
    rest?: string | null;
    rest_seconds?: number | null;
  }>;
}

export interface ProgrammeDetail extends Programme {
  seances?: SeanceProgramme[];
  sessions?: SeanceProgramme[];
}
