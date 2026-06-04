import type { CoachCard, CoachProfile, CoachTarifs, OffresTarifs } from "@/lib/types";

type CoachWithAnyTarifs = Partial<CoachProfile & CoachCard> & {
  offres_tarifs?: OffresTarifs | CoachTarifs | null;
  tarifs?: CoachTarifs | OffresTarifs | null;
  coach_offres_tarifs?: CoachTarifs | OffresTarifs | null;
};

function toPrice(value: unknown): number | undefined {
  const n = typeof value === "number" ? value : Number(String(value ?? "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export function getCoachTarifs(coach?: CoachWithAnyTarifs | null): CoachTarifs {
  const source = coach?.offres_tarifs ?? coach?.tarifs ?? coach?.coach_offres_tarifs ?? {};
  return {
    seance: toPrice(source.seance),
    pack: toPrice(source.pack),
    abonnement: toPrice(source.abonnement),
  };
}
