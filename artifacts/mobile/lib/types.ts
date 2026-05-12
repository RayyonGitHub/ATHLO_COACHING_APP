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
}
