import api, { apiFetch } from "@/lib/api";
import type { AthleteNotification, CoachNotification } from "@/lib/types";

export function fetchNotifications(): Promise<CoachNotification[]> {
  return apiFetch<CoachNotification[]>("/api/notifications/", { method: "GET", skipAuthRefresh: true });
}

export function fetchAthleteNotifications(): Promise<AthleteNotification[]> {
  return apiFetch<AthleteNotification[]>("/api/notifications-athlete/", { method: "GET", skipAuthRefresh: true });
}

export function markCoachNotificationRead(id: number): Promise<void> {
  return api.patch<void>(`/api/notifications/${id}/marquer_lu/`);
}

export function markAllCoachNotificationsRead(): Promise<void> {
  return api.post<void>("/api/notifications/marquer_tout_lu/");
}

export function markAthleteNotificationRead(id: number): Promise<void> {
  return api.patch<void>(`/api/notifications-athlete/${id}/marquer_lu/`);
}

export function markAllAthleteNotificationsRead(): Promise<void> {
  return api.post<void>("/api/notifications-athlete/marquer_tout_lu/");
}
