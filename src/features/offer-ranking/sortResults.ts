import type { CashbackOffer, EvaluatedOffer } from "@/types/cashback";

function groupRank({ type, reward }: CashbackOffer) {
  if (type === "category") return 0;
  if (reward.promotion || reward.type === "points" || reward.type === "benefit") return 2;
  return 1;
}

function availabilityRank(result: EvaluatedOffer) {
  if (result.offer.conditions.locked) return 2;
  return result.isApplicable ? 0 : 1;
}

export function sortEvaluatedOffers(
  evaluatedOffers: EvaluatedOffer[]
): EvaluatedOffer[] {
  return [...evaluatedOffers].sort((left, right) => {
    const group = groupRank(left.offer) - groupRank(right.offer);
    if (group) return group;

    const availability = availabilityRank(left) - availabilityRank(right);
    if (availability) return availability;

    // Keep direct matches ahead of related categories within their own group.
    return right.match.score - left.match.score || comparableValue(right) - comparableValue(left);
  });
}

function comparableValue(result: EvaluatedOffer) {
  return result.offer.reward.type === "points" ? 0 : result.rewardValue ?? 0;
}
