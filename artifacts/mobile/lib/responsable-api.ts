import { apiFetch } from "./api";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface DashboardKpis {
  seances_jour: number;
  coachs_actifs: number;
  clients_presents: number;
  taux_occupation: number;
  reservations_attente: number;
  cours_complets: number;
  revenus_generes: number;
}

export interface DashboardStats {
  salle_nom: string;
  kpis: DashboardKpis;
}

// ---------------------------------------------------------------------------

export interface SeancePlanning {
  id: number;
  titre: string;
  heure_debut: string; // "HH:MM"
  heure_fin: string;   // "HH:MM"
  coach_id: number | null;
  coach_nom: string;
  capacite_max: number;
  inscrits_count: number;
}

export interface PlanningResponse {
  salle_nom: string;
  date: string;
  seances: SeancePlanning[];
}

// ---------------------------------------------------------------------------

export interface CoachSupervision {
  id: number;
  nom: string;
  seances_jour: number;
  seances_mois: number;
  taux_occupation: number;
  revenus_generes: number;
  index_color: string;
  index_text: string;
}

export interface SupervisionKpis {
  total_commissions: number;
  coachs_actifs_jour: number;
  total_coachs: number;
}

export interface SupervisionResponse {
  salle_nom: string;
  kpis: SupervisionKpis;
  coachs: CoachSupervision[];
}

// ---------------------------------------------------------------------------

export interface TopCoach {
  nom: string;
  seances: number;
}

export interface HeurePointe {
  heure: string;
  nb_seances: number;
}

export interface StatistiquesResponse {
  salle_nom: string;
  mois: string;
  frequentation: number;
  taux_remplissage: number;
  revenus_mois: number;
  top_coachs: TopCoach[];
  heures_pointe: HeurePointe[];
}

// ---------------------------------------------------------------------------
// API calls
// ---------------------------------------------------------------------------

export async function fetchResponsableDashboard(): Promise<DashboardStats> {
  return apiFetch<DashboardStats>("/api/responsable/dashboard-stats/");
}

export async function fetchResponsablePlanning(
  date?: string
): Promise<PlanningResponse> {
  const path = date
    ? `/api/responsable/planning/?date=${date}`
    : "/api/responsable/planning/";
  return apiFetch<PlanningResponse>(path);
}

export async function fetchResponsableSupervision(): Promise<SupervisionResponse> {
  return apiFetch<SupervisionResponse>("/api/responsable/supervision-coachs/");
}

export async function fetchResponsableStatistiques(): Promise<StatistiquesResponse> {
  return apiFetch<StatistiquesResponse>("/api/responsable/statistiques/");
}
