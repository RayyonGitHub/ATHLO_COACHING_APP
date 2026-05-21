import api from "./api";
import type { Client, ClientDetail, CreateClientPayload, SeanceDetail } from "./types";

export function fetchClients(): Promise<Client[]> {
  return api.get<Client[]>("/api/clients/");
}

export function fetchClientDetail(id: number): Promise<ClientDetail> {
  return api.get<ClientDetail>(`/api/clients/${id}/`);
}

export function createClient(data: CreateClientPayload): Promise<Client> {
  return api.post<Client>("/api/clients/", { ...data, platform: "mobile" });
}

export function fetchClientSeances(clientId: number): Promise<SeanceDetail[]> {
  return api.get<SeanceDetail[]>(`/api/seances/?client=${clientId}`);
}
