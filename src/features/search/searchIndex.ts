import MiniSearch from "minisearch";

import { normalizeSearchText as normalize } from "@/lib/search/normalize";
import type { StaticCashbackData } from "@/lib/static-data/staticDataRepository";
import type { CashbackCategory, CashbackOffer, OfferSearchMatch } from "@/types/cashback";
import type { OfferSearchResult } from "./types";

const bankAliases: Record<string, string[]> = {
  monobank: ["mono", "моно", "монобанк"],
  pumb: ["пумб"],
  privatbank: ["приват", "приватбанк", "privat"],
  raiffeisen: ["райф", "райфайзен", "raif"],
  sense: ["сенс", "сенс банк", "sense bank"],
  kasta: ["каста", "карта каста"],
  abank: ["абанк", "а банк", "a bank"],
};

function buildHierarchy(categories: CashbackCategory[]) {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const terms = new Map<string, Set<string>>();
  const ancestors = new Map<string, Set<string>>();
  for (const category of categories) {
    for (const term of [category.name, ...category.aliases].map(normalize)) {
      if (!terms.has(term)) terms.set(term, new Set());
      terms.get(term)?.add(category.id);
    }
    const parents = new Set(category.parentIds);
    for (const id of parents) {
      for (const parent of byId.get(id)?.parentIds ?? []) parents.add(parent);
    }
    ancestors.set(category.id, parents);
  }
  return { byId, terms, ancestors };
}

export function buildOfferSearch(
  offers: CashbackOffer[],
  { banks, categories, merchants }: StaticCashbackData
) {
  const names = banks
    .flatMap(({ id, name }) =>
      [id, name, ...(bankAliases[id] ?? [])].map((term) => ({ id, term: normalize(term) }))
    )
    .sort((a, b) => b.term.length - a.term.length);
  const merchantById = new Map(merchants.map((m) => [m.id, m]));
  const { byId, terms, ancestors } = buildHierarchy(categories);
  const documents = offers.map((offer) => {
    const merchantTerms = offer.merchantIds.flatMap((id) => {
      const merchant = merchantById.get(id);
      return merchant ? [merchant.name, ...merchant.aliases].map(normalize) : [];
    });
    const categoryTerms = offer.categoryIds.flatMap((id) => {
      const category = byId.get(id);
      return category ? [category.name, ...category.aliases].map(normalize) : [];
    });
    return {
      id: offer.id,
      offer,
      title: normalize(offer.title),
      merchantTerms,
      merchants: merchantTerms.join(" "),
      categories: categoryTerms.join(" "),
      notes: normalize(offer.conditions.notes.join(" ")),
      bank: names.filter((name) => name.id === offer.bankId).map((name) => name.term).join(" "),
    };
  });
  const index = new MiniSearch({
    fields: ["title", "merchants", "categories", "bank", "notes"],
    processTerm: (word) => word.replace(/^донор(и|ів|ам|а|ом|ство)$/, "донор"),
    searchOptions: {
      combineWith: "AND",
      boost: { merchants: 4, title: 3, categories: 2, notes: 0.5 },
      prefix: true,
      fuzzy: (term) => term.length >= 5 ? 0.2 : false,
    },
  });
  index.addAll(documents);

  return (query: string): OfferSearchResult[] => {
    const text = normalize(query);
    if (!text) return [];
    // A complete bank name restricts all matches, including related categories.
    const padded = ` ${text} `;
    const bank = names.find(({ term }) => padded.includes(` ${term} `));
    const term = bank
      ? padded.replace(` ${bank.term} `, " ").trim()
      : text;
    const direct = terms.get(term);
    const broader = new Set<string>();
    for (const id of direct ?? []) {
      for (const parent of ancestors.get(id) ?? []) broader.add(parent);
    }
    // Follow each direction independently. Never include a sibling just because
    // it shares an ancestor (e.g. dentists for a pharmacy query).
    const narrower = new Set<string>();
    if (direct) {
      for (const [id, parents] of ancestors) {
        if ([...parents].some((parent) => direct.has(parent))) narrower.add(id);
      }
    }

    const matches: OfferSearchResult[] = [];
    const textScores = new Map(
      term && !direct ? index.search(term).map(({ id, score }) => [id, score]) : []
    );
    for (const { offer, title, merchantTerms } of documents) {
      if (bank && offer.bankId !== bank.id) continue;
      const ids = offer.categoryIds;
      const isCategory = offer.type === "category";
      const textScore = textScores.get(offer.id);
      let match: OfferSearchMatch | undefined;
      if (!term) {
        match = { type: "text", score: 80 };
      } else if (merchantTerms.includes(term)) {
        match = { type: "exact-merchant", score: 120 };
      } else if (direct && ids.some((id) => direct.has(id))) {
        match = { type: "category", score: isCategory ? 100 : 90 };
      } else if (title === term) {
        match = { type: "exact-title", score: 110 };
      } else if (ids.some((id) => narrower.has(id))) {
        match = { type: "child-category", score: isCategory ? 80 : 70 };
      } else if (isCategory && ids.some((id) => broader.has(id))) {
        match = { type: "parent-category", score: 60 };
      } else if (title.startsWith(term)) {
        match = { type: "title-prefix", score: 50 };
      } else if (term.length >= 3 && title.includes(term)) {
        match = { type: "title-contains", score: 40 };
      } else if (textScore !== undefined) {
        match = { type: "text", score: Math.min(30, textScore) };
      }
      if (match) matches.push({ offer, match });
    }
    return matches.sort((a, b) => b.match.score - a.match.score);
  };
}

export function searchOffers(offers: CashbackOffer[], query: string, data: StaticCashbackData) {
  return buildOfferSearch(offers, data)(query);
}
