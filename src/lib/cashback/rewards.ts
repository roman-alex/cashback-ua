import type { CashbackOffer, EvaluatedOffer, FundingSource } from "@/types/cashback";

type SelectedReward = Pick<EvaluatedOffer, "rewardValue" | "preferredSource">;

// A partial breakdown only confirms the listed rate. No breakdown means a shared reward.
export function getFundingRates({ rates }: CashbackOffer["reward"]) {
  return rates && (rates.credit !== null || rates.own !== null) ? rates : undefined;
}

export function selectReward(offer: CashbackOffer, creditPriority: boolean): SelectedReward {
  const { reward, fundingSources } = offer;
  const sources: FundingSource[] = creditPriority ? ["credit"] : ["credit", "own"];
  const rates = getFundingRates(reward);
  if (!rates) {
    return {
      rewardValue: sources.some((source) => fundingSources.includes(source))
        ? reward.value
        : null,
      preferredSource: fundingSources.length === 1 ? fundingSources[0] : undefined,
    };
  }

  let rewardValue: number | null = null;
  let preferredSource: FundingSource | undefined;
  for (const source of sources) {
    const rate = rates[source];
    if (rate === null || !fundingSources.includes(source)) continue;
    if (rewardValue === null || rate > rewardValue) {
      rewardValue = rate;
      preferredSource = source;
    } else if (rate === rewardValue) {
      preferredSource = undefined;
    }
  }

  return { rewardValue, preferredSource };
}
