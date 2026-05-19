import api from "@/lib/api";
import type { AthleteNotification, CoachNotification } from "@/lib/types";

export function fetchNotifications(): Promise<CoachNotification[]> {
  return api.get<CoachNotification[]>("/api/notifications/");
}

export function fetchAthleteNotifications(): Promise<AthleteNotification[]> {
  return api.get<AthleteNotification[]>("/api/notifications-athlete/");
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
