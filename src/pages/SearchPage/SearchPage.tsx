import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ListFilter } from "lucide-react";

import { ResultList } from "@/components/ResultList/ResultList";
import { SearchInput } from "@/components/SearchInput/SearchInput";
import { evaluateSearchResults } from "@/features/offer-evaluation/evaluateSearchResults";
import { getDefaultCategoryOffers } from "@/features/offer-evaluation/getDefaultCategoryOffers";
import { buildOfferSearch } from "@/features/search/searchIndex";
import { formatUkrainianPeriod } from "@/lib/dates/period";
import { cn } from "@/lib/utils";
import { useCashbackData } from "@/hooks/useCashbackData";
import { useCurrentPeriod } from "@/hooks/useCurrentPeriod";
import type { Bank } from "@/types/cashback";

const bankFilterStorageKey = "cashback-ua-disabled-bank-ids";
const creditPriorityKey = "cashback-ua-credit-priority";

export function SearchPage() {
  const period = useCurrentPeriod();
  const cashbackData = useCashbackData(period);
  const [query, setQuery] = useState("");
  const [isBankFilterOpen, setIsBankFilterOpen] = useState(false);
  const [disabledBankIds, setDisabledBankIds] = useStoredDisabledBankIds();
  const [creditPriority, setCreditPriority] = useState(() => {
    try {
      return window.localStorage.getItem(creditPriorityKey) !== "false";
    } catch {
      return true;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(creditPriorityKey, String(creditPriority));
    } catch {
      // The preference still works for this session in private browsing.
    }
  }, [creditPriority]);
  const isDefaultMode = query.trim().length === 0;
  const catalog = useMemo(() => {
    if (cashbackData.status !== "available") return null;
    const offers = cashbackData.currentMonthOffers.data.offers.filter(
      (offer) => !disabledBankIds.includes(offer.bankId)
    );
    return { offers, search: buildOfferSearch(offers, cashbackData.staticData) };
  }, [cashbackData, disabledBankIds]);

  const visibleOffers = !catalog
    ? []
    : isDefaultMode
      ? getDefaultCategoryOffers({ offers: catalog.offers, creditPriority, period })
      : evaluateSearchResults({ search: catalog.search, creditPriority, query, period }).evaluatedOffers;
  const hasResults = visibleOffers.length > 0;

  return (
    <section className="space-y-5">
      {cashbackData.status === "loading" ? (
        <EmptyState
          title="Завантажуємо кешбеки"
          text="Підтягуємо актуальні дані для пошуку."
        />
      ) : cashbackData.status === "error" ? (
        <EmptyState
          title="Не вдалося завантажити дані"
          text="Перевірте підключення або спробуйте оновити сторінку."
        />
      ) : cashbackData.status === "missing" ? (
        <MissingCurrentMonthState
          latestArchivePeriod={
            cashbackData.currentMonthOffers.latestArchivePeriod
          }
          period={period}
        />
      ) : (
        <div className="space-y-2">
          <div className="space-y-2">
            <h1 className="px-0.5 text-2xl font-semibold leading-8">
              Кешбек та знижки
            </h1>
            <div className="flex items-center gap-2">
              <SearchInput
                className="min-w-0 flex-1"
                onChange={setQuery}
                value={query}
              />
              <button
                aria-expanded={isBankFilterOpen}
                aria-label="Фільтр банків"
                className={cn(
                  "inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isBankFilterOpen && "border-transparent text-primary ring-2 ring-ring"
                )}
                onClick={() => setIsBankFilterOpen((isOpen) => !isOpen)}
                type="button"
              >
                <ListFilter className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {isBankFilterOpen ? (
              <BankFilterPanel
                banks={cashbackData.staticData.banks}
                disabledBankIds={disabledBankIds}
                onToggleBank={(bankId) =>
                  setDisabledBankIds((currentBankIds) =>
                    currentBankIds.includes(bankId)
                      ? currentBankIds.filter((id) => id !== bankId)
                      : [...currentBankIds, bankId]
                  )
                }
              />
            ) : null}
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 px-0.5 text-sm font-medium">
              <input
                className="h-5 w-5 shrink-0 cursor-pointer rounded accent-primary focus-visible:ring-2 focus-visible:ring-ring"
                type="checkbox"
                checked={creditPriority}
                onChange={(event) => setCreditPriority(event.currentTarget.checked)}
                aria-label="Пріоритет кредитних коштів"
                aria-describedby="credit-priority-help"
              />
              <span>
                Пріоритет кредитних коштів
                <span id="credit-priority-help" className="block text-xs font-normal text-muted-foreground">
                  {creditPriority ? "Кешбек за кредитні кошти" : "Найвищий кешбек за обома типами коштів"}
                </span>
              </span>
            </label>
          </div>

          {hasResults ? (
            <ResultList
              offers={visibleOffers}
              staticData={cashbackData.staticData}
              title={isDefaultMode ? "Найкращі категорії" : "Знайдено"}
            />
          ) : (
            <EmptyState
              title={isDefaultMode ? "Немає категорій" : "Немає збігів"}
              text={
                isDefaultMode
                  ? "Перевірте фільтр банків або змініть пріоритет коштів."
                  : "Спробуйте іншу назву магазину, сервісу або категорії."
              }
            />
          )}
        </div>
      )}
    </section>
  );
}

function BankFilterPanel({
  banks,
  disabledBankIds,
  onToggleBank,
}: {
  banks: Bank[];
  disabledBankIds: string[];
  onToggleBank: (bankId: string) => void;
}) {
  return (
    <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-border bg-card p-1.5">
      {banks
        .filter((bank) => bank.active)
        .map((bank) => {
          const isEnabled = !disabledBankIds.includes(bank.id);

          return (
            <button
              className={cn(
                "flex h-8 items-center justify-center rounded-lg px-2 text-center text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isEnabled
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              )}
              key={bank.id}
              aria-pressed={isEnabled}
              onClick={() => onToggleBank(bank.id)}
              type="button"
            >
              {getBankFilterLabel(bank)}
            </button>
          );
        })}
    </div>
  );
}

function useStoredDisabledBankIds() {
  const [disabledBankIds, setDisabledBankIds] = useState<string[]>(() => {
    if (typeof window === "undefined") {
      return [];
    }

    try {
      const storedValue = window.localStorage.getItem(bankFilterStorageKey);
      const parsedValue = storedValue ? JSON.parse(storedValue) : [];

      return Array.isArray(parsedValue)
        ? parsedValue.filter((value): value is string => typeof value === "string")
        : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(bankFilterStorageKey, JSON.stringify(disabledBankIds));
    } catch {
      // Storage may be disabled.
    }
  }, [disabledBankIds]);

  return [disabledBankIds, setDisabledBankIds] as const;
}

function getBankFilterLabel(bank: Bank) {
  switch (bank.id) {
    case "abank":
      return "Abank";
    case "monobank":
      return "Mono";
    case "privatbank":
      return "Privat";
    case "pumb":
      return "Pumb";
    case "raiffeisen":
      return "Raif";
    default:
      return bank.name;
  }
}

function MissingCurrentMonthState({
  latestArchivePeriod,
  period,
}: {
  latestArchivePeriod: string | null;
  period: string;
}) {
  return (
    <EmptyState
      title={`Немає даних за ${formatUkrainianPeriod(period)}`}
      text={
        latestArchivePeriod
          ? `Поточні пропозиції не підставляються з минулого місяця. Останній архів: ${formatUkrainianPeriod(
              latestArchivePeriod
            )}.`
          : "Додайте JSON-файл поточного місяця, щоб увімкнути пошук."
      }
      action={
        latestArchivePeriod ? (
          <p className="text-sm text-muted-foreground">
            Останній доступний місяць лишається в JSON-даних для майбутнього
            архіву.
          </p>
        ) : null
      }
    />
  );
}

function EmptyState({
  action,
  text,
  title,
}: {
  action?: ReactNode;
  text: string;
  title: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-card p-5 text-card-foreground">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{text}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
