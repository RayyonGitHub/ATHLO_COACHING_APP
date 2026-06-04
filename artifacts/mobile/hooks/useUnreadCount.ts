import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { DeviceEventEmitter } from "react-native";

import { fetchConversations } from "@/lib/messages-api";

export function useUnreadCount(): number {
  const [count, setCount] = useState(0);

  const load = useCallback(async () => {
    try {
      const convs = await fetchConversations();
      setCount(convs.reduce((acc, c) => acc + (c.unread_count ?? 0), 0));
    } catch {
      // Badge refresh is non-critical.
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  useEffect(() => {
    void load();
    const interval = setInterval(load, 30_000);
    const subscription = DeviceEventEmitter.addListener("messages:read", load);

    return () => {
      subscription.remove();
      clearInterval(interval);
    };
  }, [load]);

  return count;
}
