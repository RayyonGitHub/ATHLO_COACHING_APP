import { useCallback, useEffect, useState } from "react";

import { fetchConversations } from "@/lib/messages-api";
import type { Conversation } from "@/lib/types";

interface MessagesState {
  conversations: Conversation[];
  isLoading: boolean;
  error: string | null;
  totalUnread: number;
  refetch: () => Promise<void>;
}

export function useMessages(): MessagesState {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await fetchConversations();
      setConversations(data);
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Erreur de chargement");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const totalUnread = conversations.reduce((acc, c) => acc + (c.unread_count ?? 0), 0);

  return { conversations, isLoading, error, totalUnread, refetch: load };
}
