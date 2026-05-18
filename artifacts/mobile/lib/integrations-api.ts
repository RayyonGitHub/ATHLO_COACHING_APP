import api from "./api";
import type { ExternalActivity, PerformanceRecord } from "./types";

export function fetchActivities(): Promise<ExternalActivity[]> {
  return api.get<ExternalActivity[]>("/api/athlete/integrations/activities/");
}

export function recordPerformance(data: PerformanceRecord): Promise<void> {
  return api.post<void>("/api/athlete/performance/record/", data);
}
