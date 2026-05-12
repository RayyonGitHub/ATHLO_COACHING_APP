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
  starts_at?: string | null;
  start_time?: string | null;
  date?: string | null;
  duration_minutes?: number | null;
  duration?: string | null;
  status?: string | null;
  client?: Client | null;
  athlete?: Client | null;
  programme?: Programme | null;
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
