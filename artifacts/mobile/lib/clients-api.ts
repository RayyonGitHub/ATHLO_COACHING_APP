import api from "./api";
import type { Client, ClientDetail, CreateClientPayload, SeanceDetail } from "./types";

function asArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (
    value &&
    typeof value === "object" &&
    "results" in value &&
    Array.isArray((value as { results?: unknown }).results)
  ) {
    return (value as { results: T[] }).results;
  }
  return [];
}

export function fetchClients(): Promise<Client[]> {
  return api
    .get<Client[] | { results?: Client[] }>("/api/clients/")
    .then((data) => asArray<Client>(data));
}

export function fetchClientDetail(id: number): Promise<ClientDetail> {
  return api.get<ClientDetail>(`/api/clients/${id}/`);
}

export function updateClient(
  id: number,
  data: Partial<ClientDetail>
): Promise<ClientDetail> {
  return api.patch<ClientDetail>(`/api/clients/${id}/`, data);
}

export function deleteClient(id: number): Promise<void> {
  return api.delete<void>(`/api/clients/${id}/`);
}

export function createClient(data: CreateClientPayload): Promise<Client> {
  return api.post<Client>("/api/clients/", { ...data, platform: "mobile" });
}

export function fetchClientSeances(clientId: number): Promise<SeanceDetail[]> {
  return api
    .get<SeanceDetail[] | { results?: SeanceDetail[] }>(`/api/seances/?client=${clientId}`)
    .then((data) => asArray<SeanceDetail>(data));
}
