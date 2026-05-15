import { useEffect, useState } from "react";

import { fetchConversations } from "@/lib/messages-api";

export function useUnreadCount(): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const convs = await fetchConversations();
        if (mounted) {
          setCount(convs.reduce((acc, c) => acc + (c.unread_count ?? 0), 0));
        }
      } catch {
        // silent — badge is non-critical
      }
    };

    load();
    const interval = setInterval(load, 30_000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  return count;
}
