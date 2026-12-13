import { evaluateOffer } from "@/features/offer-evaluation/evaluateOffer";
import type { CashbackOffer, EvaluatedOffer } from "@/types/cashback";

export interface DefaultCategoryOffersInput {
  offers: CashbackOffer[];
  period: string;
  creditPriority?: boolean;
  currentDate?: Date;
}

export function getDefaultCategoryOffers(
  input: DefaultCategoryOffersInput
): EvaluatedOffer[] {
  const bestByCategoryId = new Map<string, EvaluatedOffer[]>();

  for (const offer of input.offers) {
    const categoryId = offer.categoryIds[0];

    if (
      offer.type !== "category" ||
      offer.reward.type !== "percent" ||
      !categoryId
    ) {
      continue;
    }

    const evaluatedOffer = evaluateOffer({
      creditPriority: input.creditPriority,
      currentDate: input.currentDate,
      match: { score: 1, type: "category" },
      offer,
      period: input.period,
    });

    const value = evaluatedOffer.rewardValue;
    if (!evaluatedOffer.isApplicable || value === null || value <= 0) {
      continue;
    }

    const currentBest = bestByCategoryId.get(categoryId);

    if (!currentBest || value > (currentBest[0].rewardValue ?? 0)) {
      bestByCategoryId.set(categoryId, [evaluatedOffer]);
    } else if (value === currentBest[0].rewardValue) {
      currentBest.push(evaluatedOffer);
    }
  }

  return [...bestByCategoryId.values()].flat().sort(
    (left, right) => (right.rewardValue ?? 0) - (left.rewardValue ?? 0)
  );
}
