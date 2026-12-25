import {
  Bed,
  BookOpen,
  BriefcaseMedical,
  Brush,
  Bus,
  CalendarDays,
  Car,
  Clapperboard,
  Dumbbell,
  Flower2,
  Fuel,
  Gamepad2,
  Gift,
  Home,
  Landmark,
  LockKeyhole,
  PawPrint,
  Plane,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Store,
  Tag,
  Tags,
  Utensils,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import { getFundingRates } from "@/lib/cashback/rewards";
import type { CashbackOffer, EvaluatedOffer } from "@/types/cashback";

/* eslint-disable react-refresh/only-export-components */
export function OfferCard({
  bankId,
  bankName,
  offer,
}: {
  bankId: string;
  bankName: string;
  offer: EvaluatedOffer;
}) {
  const bankBadge = getBankBadge(bankId, bankName);
  const categoryBadge = getCategoryBadge(offer.offer.categoryIds[0]);
  const CategoryIcon = categoryBadge.icon;
  const sourceBadge = getSourceBadge(offer.offer.type);
  const SourceIcon = sourceBadge.icon;
  const { conditions, reward } = offer.offer;
  const { locked, notes } = conditions;
  const activation = getActivationLabel(offer.offer);
  const expiry = formatExpiry(offer.offer);

  return (
    <article className="flex min-w-0 flex-col rounded-xl border border-border bg-card px-3 py-2.5 text-card-foreground">
      <div className="flex items-start gap-3">
        <span
          className={`relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-sm sm:h-12 sm:w-12 ${categoryBadge.className}`}
          aria-hidden="true"
        >
          <CategoryIcon className="h-6 w-6" strokeWidth={2.4} />
          <span
            className={`absolute -right-1 -top-1 inline-flex h-5 w-5 items-center justify-center rounded-lg border-2 border-card text-white ${sourceBadge.className}`}
          >
            <SourceIcon className="h-3 w-3" strokeWidth={2.6} />
          </span>
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-base font-semibold leading-5">
            {offer.offer.title}
          </h3>
          <div className="mt-0.5 break-words text-sm leading-5 text-slate-400">
            <OfferSubtitle result={offer} />
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <span className={`text-lg font-semibold leading-5 tabular-nums ${locked ? "text-muted-foreground line-through" : ""}`}>
            {formatRewardValue(offer)}
          </span>
          <span className={`inline-flex min-w-12 justify-center rounded px-1.5 py-0.5 text-[11px] font-semibold text-white ${bankBadge.className}`}>
            {bankBadge.label}
          </span>
        </div>
      </div>

      {locked && (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-amber-300">
          <LockKeyhole size={13} aria-hidden="true" />
          Заблоковано на скриншоті банку
        </p>
      )}
      {offer.match.type === "parent-category" && (
        <p className="mt-2 text-xs leading-4 text-slate-400">
          Ширша категорія · перевірте умови для цієї покупки
        </p>
      )}
      {offer.rewardValue === null && !offer.offer.fundingSources.includes("credit") && (
        <p className="mt-2 text-xs text-amber-300">Недоступно за кредитні кошти</p>
      )}
      {notes.map((note) => (
        <p className="mt-1.5 text-xs font-medium leading-4 text-amber-200" key={note}>
          {note}
        </p>
      ))}
      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-xs leading-4 text-slate-400">
        {!locked && <span>{activation}</span>}
        {reward.maxAmount !== null && (
          <span className="font-medium text-slate-300">Ліміт {formatMoney(reward.maxAmount)}</span>
        )}
        <span className="ml-auto inline-flex items-center gap-1">
          <CalendarDays size={13} aria-hidden="true" />
          {expiry}
        </span>
      </div>
    </article>
  );
}

function getActivationLabel({ activation, conditions, type }: CashbackOffer) {
  if (activation.mode === "automatic") {
    return type === "partner" ? "Вже підключено банком" : "Автоматично";
  }
  if (conditions.categoryLimit) {
    return `До ${conditions.categoryLimit} категорій на вибір`;
  }
  return activation.requiredBeforePurchase ? "Потрібна активація" : "Без активації";
}

function formatExpiry({ validTo, expiry }: CashbackOffer) {
  if (expiry === "unknown") return "Строк не вказано";
  const date = validTo.split("-").reverse().join(".");
  return expiry === "estimated" ? "Орієнтовно до " + date : "До " + date;
}

const number = new Intl.NumberFormat("uk-UA", { maximumFractionDigits: 2 });
const money = new Intl.NumberFormat("uk-UA", {
  currency: "UAH",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
  style: "currency",
});

function OfferSubtitle({ result }: { result: EvaluatedOffer }) {
  const { description, fundingSources, reward, type } = result.offer;
  const rates = getFundingRates(reward);
  if (!rates) {
    const text = description.replace(/\.$/, "").replace(/(\d)\.(\d+%)/g, "$1,$2");
    if (type === "category" && fundingSources.includes("credit") && fundingSources.includes("own")) {
      return <>{text}<span className="block text-xs">Враховано для кредитних і власних коштів</span></>;
    }
    return text;
  }
  if (rates.credit === rates.own) return "Кредитні й власні кошти";
  const first = result.preferredSource === "own" ? "own" : "credit";
  const second = first === "own" ? "credit" : "own";
  const labels = {
    own: rates.own === null ? "Власні — не вказано" : number.format(rates.own) + "% власні",
    credit: rates.credit === null ? "Кредитні — не вказано" : number.format(rates.credit) + "% кредитні",
  };
  return (
    <div className="flex flex-wrap gap-x-2">
      <span className="whitespace-nowrap font-medium text-slate-200">
        {labels[first]}
      </span>
      <span className="whitespace-nowrap">
        {labels[second]}
      </span>
    </div>
  );
}

interface CategoryBadge {
  className: string;
  icon: LucideIcon;
}

interface SourceBadge {
  className: string;
  icon: LucideIcon;
}

export function formatRewardValue({ offer, rewardValue }: EvaluatedOffer) {
  if (rewardValue === null) return "—";
  const prefix = offer.reward.upTo ? "до " : "";
  switch (offer.reward.type) {
    case "benefit": return "Бонус";
    case "fixed": return prefix + formatMoney(rewardValue);
    case "points": return prefix + number.format(rewardValue) + " Cash’u";
    case "percent": return prefix + number.format(rewardValue) + "%";
  }
}

export function formatMoney(value: number) {
  return money.format(value);
}

function getBankBadge(bankId: string, bankName: string) {
  switch (bankId) {
    case "abank":
      return {
        className: "bg-green-600",
        label: "Abank",
      };
    case "kasta":
      return {
        className: "bg-orange-600",
        label: "Kasta",
      };
    case "monobank":
      return {
        className: "bg-cyan-600",
        label: "Mono",
      };
    case "pumb":
      return {
        className: "bg-red-600",
        label: "Pumb",
      };
    case "privatbank":
      return {
        className: "bg-green-600",
        label: "Privat",
      };
    case "raiffeisen":
      return {
        className: "bg-yellow-600",
        label: "Raif",
      };
    case "sense":
      return {
        className: "bg-violet-600",
        label: "Sense",
      };
    default:
      return {
        className: "bg-slate-600",
        label: bankName,
      };
  }
}

function getCategoryBadge(categoryId: string | undefined): CategoryBadge {
  switch (categoryId) {
    case "auto":
      return { className: "bg-slate-600", icon: Car };
    case "air-tickets":
      return { className: "bg-blue-600", icon: Plane };
    case "beauty":
      return { className: "bg-pink-500", icon: Brush };
    case "books":
      return { className: "bg-rose-500", icon: BookOpen };
    case "cinema":
      return { className: "bg-red-500", icon: Clapperboard };
    case "clothing":
    case "shoes":
      return { className: "bg-orange-500", icon: Shirt };
    case "duty-free":
      return { className: "bg-blue-500", icon: ShoppingBag };
    case "electronics":
    case "gadgets-payment":
      return { className: "bg-sky-500", icon: Smartphone };
    case "entertainment":
      return { className: "bg-green-500", icon: Gift };
    case "fitness":
    case "sports":
      return { className: "bg-orange-600", icon: Dumbbell };
    case "flowers":
      return { className: "bg-blue-700", icon: Flower2 };
    case "fuel":
      return { className: "bg-emerald-600", icon: Fuel };
    case "gaming":
      return { className: "bg-indigo-500", icon: Gamepad2 };
    case "hardware-stores":
      return { className: "bg-teal-500", icon: Wrench };
    case "hotels":
      return { className: "bg-amber-700", icon: Bed };
    case "medical":
    case "pharmacies":
    case "psychotherapy":
    case "dentistry":
      return { className: "bg-cyan-500", icon: BriefcaseMedical };
    case "multimarkets":
      return { className: "bg-purple-500", icon: Sparkles };
    case "pets":
      return { className: "bg-teal-500", icon: PawPrint };
    case "products":
      return { className: "bg-lime-500", icon: Store };
    case "restaurants":
      return { className: "bg-yellow-500", icon: Utensils };
    case "taxi":
      return { className: "bg-amber-500", icon: Car };
    case "toys":
      return { className: "bg-fuchsia-500", icon: Gift };
    case "transport":
      return { className: "bg-violet-600", icon: Bus };
    case "utilities":
      return { className: "bg-slate-500", icon: Home };
    default:
      return { className: "bg-slate-600", icon: Tags };
  }
}

function getSourceBadge(offerType: string): SourceBadge {
  if (offerType === "category") {
    return { className: "bg-orange-500", icon: Landmark };
  }

  return { className: "bg-violet-600", icon: Tag };
}
