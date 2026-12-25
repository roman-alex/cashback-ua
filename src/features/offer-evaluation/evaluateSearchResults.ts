import { evaluateOffer } from "@/features/offer-evaluation/evaluateOffer";
import { sortEvaluatedOffers } from "@/features/offer-ranking/sortResults";
import { buildOfferSearch } from "@/features/search/searchIndex";
import type { StaticCashbackData } from "@/lib/static-data/staticDataRepository";
import type { CashbackOffer, EvaluatedOffer } from "@/types/cashback";

export type EvaluateSearchInput = {
  query: string;
  period: string;
  creditPriority?: boolean;
  currentDate?: Date;
} & (
  | { search: ReturnType<typeof buildOfferSearch> }
  | { offers: CashbackOffer[]; staticData: StaticCashbackData }
);

export interface EvaluateSearchOutput {
  evaluatedOffers: EvaluatedOffer[];
}

export function evaluateSearchResults(
  input: EvaluateSearchInput
): EvaluateSearchOutput {
  const search = "search" in input
    ? input.search
    : buildOfferSearch(input.offers, input.staticData);
  const evaluatedOffers = search(input.query)
    .map((result) =>
      evaluateOffer({
        creditPriority: input.creditPriority,
        offer: result.offer,
        match: result.match,
        period: input.period,
        currentDate: input.currentDate,
      })
    )
    // Locked and unavailable offers remain visible at the end of their group.
    .filter((offer) => offer.isCurrentlyValid);

  return {
    evaluatedOffers: sortEvaluatedOffers(evaluatedOffers),
  };
}
