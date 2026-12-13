import type { CashbackOffer, OfferSearchMatch } from "@/types/cashback";

export interface OfferSearchResult {
  offer: CashbackOffer;
  match: OfferSearchMatch;
}
