import { useCallback, useEffect, useState } from "react";

import { fetchAthleteNotifications, fetchNotifications } from "@/lib/notifications-api";
import type { AthleteNotification, CoachNotification } from "@/lib/types";

export function useCoachNotifications() {
  const [notifications, setNotifications] = useState<CoachNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchNotifications();
      setNotifications(data);
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Erreur de chargement");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const unreadCount = notifications.filter((n) => !n.est_lu).length;
  return { notifications, unreadCount, isLoading, error, refetch: load };
}

export function useAthleteNotifications() {
  const [notifications, setNotifications] = useState<AthleteNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchAthleteNotifications();
      setNotifications(data);
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Erreur de chargement");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const unreadCount = notifications.filter((n) => !n.est_lu).length;
  return { notifications, unreadCount, isLoading, error, refetch: load };
}
