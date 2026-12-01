# Cashback Aggregator — Codex Project Plan

## 1. Purpose

Build a mobile-first PWA that aggregates cashback offers from Ukrainian banks and helps users choose the best card for a purchase.

The app must:

- let users select banks and cards they own;
- let users mark cashback offers activated for the current month;
- search offers by merchant, alias, category, and MCC;
- filter by own or credit funds;
- filter by online or offline payment;
- show the best available offers from the user's cards first;
- show more profitable offers from other banks afterward;
- provide an archive of bank cashback offers from previous months.

Cashback data is maintained manually in JSON files.

User settings are stored only in `localStorage`.

---

## 2. Technology stack

Use:

- React
- TypeScript with strict mode
- Vite
- React Router with `createHashRouter`
- Tailwind CSS
- shadcn/ui
- Zod
- MiniSearch
- vite-plugin-pwa
- ESLint
- GitHub Actions
- GitHub Pages

Do not add:

- backend;
- database;
- authentication;
- Redux;
- Zustand;
- React Query;
- Next.js;
- Firebase;
- Vitest;
- Testing Library;
- unit tests;
- external bank APIs.

---

## 3. Deployment

The app is a static React SPA deployed to GitHub Pages.

Deployment must run automatically after every push to `main`.

GitHub Actions pipeline:

1. `npm ci`
2. `npm run lint`
3. `npm run typecheck`
4. `npm run validate-data`
5. `npm run build`
6. upload `dist`
7. deploy to GitHub Pages

Use official GitHub Pages actions.

Use `createHashRouter` so routes work correctly on GitHub Pages.

Expected routes:

- `/#/`
- `/#/settings`
- `/#/archive`

Do not create routes for individual banks or offers.

---

## 4. Pages

### Search page — `/#/`

Main application page.

Must contain:

- current month title;
- search input;
- optional purchase amount;
- filters;
- grouped cashback results;
- monthly setup banner;
- missing-current-month-data state.

Search examples:

- `Kims`
- `Кімс`
- `Кимс`
- `хімчистка`
- `продукти`
- `5411`

Search fields:

- merchant name;
- merchant aliases;
- category name;
- category aliases;
- MCC codes;
- offer title;
- bank name.

Filters:

- my banks / all banks;
- selected cards;
- own funds;
- credit funds;
- online;
- offline;
- ready-to-use;
- requires activation.

### Settings page — `/#/settings`

Sections:

1. My banks
2. My cards
3. Current-month cashback offers

Selected banks and cards persist until the user changes them.

Cashback activation settings apply only to the current month.

Automatic offers are read-only and shown as automatically active.

Manual offers can be marked as activated.

Personal offers can be marked as activated or unavailable.

The user only sees activation settings for the current month.

### Archive page — `/#/archive`

Shows historical bank cashback data from monthly JSON files.

Does not show historical user activation settings.

Filters:

- year;
- month;
- bank;
- category;
- merchant;
- offer type;
- activation mode;
- funding source;
- channel.

---

## 5. Monthly behavior

Monthly cashback files:

```text
src/data/offers/2026-07.json
src/data/offers/2026-08.json
```

At startup:

1. Read the local device date.
2. Generate period key in `YYYY-MM`.
3. Load current-month offers.
4. Load selected banks and cards.
5. Load current-month activation settings.
6. Build search index.
7. Evaluate and group results.

Use local date methods:

```ts
export function getPeriodKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');

  return `${year}-${month}`;
}
```

Do not use UTC month calculations.

Recheck the month:

- on application start;
- on window focus;
- on `visibilitychange`.

When the month changes:

- selected banks remain selected;
- selected cards remain selected;
- current-month activation settings are reset;
- previous activation settings are not preserved;
- a new monthly setup banner is shown.

Banner:

> Новий місяць — позначте підключені кешбеки

If current-month JSON does not exist:

- do not show previous-month offers as current;
- show an explicit empty state;
- provide a link to the latest archive month when available.

---

## 6. localStorage

### Persistent preferences

Key:

```text
cashback:user-preferences
```

```ts
interface UserPreferences {
  selectedBankIds: string[];
  selectedCardIds: string[];
  defaultFundingSource: 'all' | 'own' | 'credit';
  defaultChannel: 'all' | 'online' | 'offline';
  schemaVersion: number;
  updatedAt: string;
}
```

### Current-month preferences

Key:

```text
cashback:current-month-preferences
```

```ts
type CurrentMonthOfferStatus =
  | 'activated'
  | 'not-available';

interface CurrentMonthOfferPreference {
  offerId: string;
  status: CurrentMonthOfferStatus;
  updatedAt: string;
}

interface CurrentMonthPreferences {
  period: string;
  offerPreferences: CurrentMonthOfferPreference[];
  schemaVersion: number;
  updatedAt: string;
}
```

Rules:

- only one current-month object is stored;
- absence of a preference means `unknown`;
- do not persist `unknown`;
- automatic offers require no storage record;
- when the month changes, replace this object with an empty object for the new period;
- clearing localStorage may remove all user settings; this is acceptable for MVP.

Create typed storage repositories.

Do not access localStorage directly inside presentational components.

Validate stored values with Zod.

Corrupted storage must not crash the app.

---

## 7. Project structure

```text
src/
├── app/
│   ├── App.tsx
│   ├── router.tsx
│   └── providers.tsx
├── pages/
│   ├── SearchPage/
│   ├── SettingsPage/
│   └── ArchivePage/
├── features/
│   ├── search/
│   ├── filters/
│   ├── offer-evaluation/
│   ├── offer-ranking/
│   ├── bank-selection/
│   ├── card-selection/
│   └── monthly-offer-selection/
├── components/
│   ├── layout/
│   ├── ui/
│   ├── OfferCard/
│   ├── OfferDetailsDrawer/
│   ├── SearchInput/
│   ├── SearchFilters/
│   ├── ResultGroup/
│   └── MonthlySetupBanner/
├── data/
│   ├── banks.json
│   ├── cards.json
│   ├── categories.json
│   ├── merchants.json
│   └── offers/
├── lib/
│   ├── dates/
│   ├── storage/
│   ├── search/
│   ├── cashback/
│   └── validation/
├── schemas/
├── types/
├── hooks/
├── styles/
└── main.tsx

scripts/
└── validate-data.ts

.github/
└── workflows/
    └── deploy.yml
```

Keep business logic separate from UI.

---

## 8. Data models

### Bank

```ts
interface Bank {
  id: string;
  name: string;
  slug: string;
  logo: string;
  active: boolean;
}
```

### Card

```ts
type PaymentSystem = 'visa' | 'mastercard';

interface Card {
  id: string;
  bankId: string;
  name: string;
  paymentSystems: PaymentSystem[];
  supportsOwnFunds: boolean;
  supportsCreditFunds: boolean;
  active: boolean;
}
```

### Category

```ts
interface CashbackCategory {
  id: string;
  name: string;
  aliases: string[];
  mccCodes: string[];
}
```

MCC values are strings with exactly four digits.

### Merchant

```ts
interface Merchant {
  id: string;
  name: string;
  aliases: string[];
  categoryIds: string[];
  mccCodes: string[];
  active: boolean;
}
```

### Monthly offers file

```ts
interface MonthlyOffersData {
  period: string;
  updatedAt: string;
  offers: CashbackOffer[];
}
```

The period inside the file must match the filename.

### Cashback offer

```ts
type OfferType =
  | 'category'
  | 'partner'
  | 'base'
  | 'personal'
  | 'welcome'
  | 'special';

type FundingSource = 'own' | 'credit';

type PaymentChannel = 'online' | 'offline';

type ActivationMode =
  | 'automatic'
  | 'manual'
  | 'category-selection'
  | 'personal-confirmation'
  | 'registration';

interface CashbackOffer {
  id: string;
  offerKey?: string;

  bankId: string;
  cardIds: string[];

  type: OfferType;

  title: string;
  description: string;

  categoryIds: string[];
  merchantIds: string[];
  mccCodes: string[];

  reward: {
    type: 'percent' | 'fixed';
    value: number;
    maxAmount: number | null;
    currency: 'UAH';
  };

  fundingSources: FundingSource[];
  channels: PaymentChannel[];

  activation: {
    mode: ActivationMode;
    requiredBeforePurchase: boolean;
    instructions: string | null;
    actionUrl: string | null;
  };

  conditions: {
    minPurchaseAmount: number | null;
    firstPurchaseOnly: boolean;
    newCustomerOnly: boolean;
    paymentSystems: PaymentSystem[];
    notes: string[];
  };

  validFrom: string;
  validTo: string;

  source: {
    type: 'official' | 'editorial' | 'manual' | 'community';
    url: string | null;
    verifiedAt: string;
  };

  status: 'draft' | 'active' | 'disabled';
}
```

Offer IDs include the period:

```text
sense-2026-07-kims
monobank-2026-07-groceries
```

---

## 9. Activation modes

### automatic

No user action required.

Display:

> Автоматично

Treat as activated for eligible cards.

### manual

User must activate in the bank app.

Display:

> Потрібно підключити

### category-selection

User must choose the category for the current month.

Display:

> Виберіть категорію

### personal-confirmation

Offer may be unavailable to some users.

Display:

> Персональна пропозиція

Allow:

- activated;
- not available.

### registration

User must register, follow a link, enter a promo code, or complete another action.

Display:

> Потрібна реєстрація

---

## 10. Search

Use MiniSearch.

Build search documents from:

- offer title;
- bank name;
- merchant names;
- merchant aliases;
- category names;
- category aliases;
- MCC codes.

Normalization:

- lowercase;
- trim;
- collapse spaces;
- normalize apostrophes;
- preserve Ukrainian and English.

Ranking priority:

1. exact merchant name;
2. merchant alias;
3. exact MCC;
4. exact category;
5. category alias;
6. fuzzy text.

Exact MCC search must have high priority.

Do not combine search relevance, card ownership, activation, and reward into one unexplained score.

Use separate stages:

1. search relevance;
2. offer applicability;
3. card ownership;
4. activation status;
5. expected reward;
6. result grouping;
7. sorting.

---

## 11. Offer evaluation

```ts
interface EvaluatedOffer {
  offer: CashbackOffer;

  belongsToUser: boolean;
  ownsEligibleCard: boolean;

  isCurrentlyValid: boolean;
  isActivated: boolean;
  isApplicable: boolean;

  activationStatus:
    | 'automatic'
    | 'activated'
    | 'unknown'
    | 'not-available';

  expectedReward: number | null;

  match: {
    type:
      | 'exact-merchant'
      | 'merchant-alias'
      | 'exact-mcc'
      | 'category'
      | 'category-alias'
      | 'text';

    score: number;
  };

  missingRequirements: string[];
}
```

Check:

- current period;
- validity dates;
- selected bank;
- selected card;
- payment system;
- funding source;
- channel;
- minimum purchase;
- activation state;
- merchant/category/MCC match.

---

## 12. Reward calculation

Percent reward:

```ts
reward = purchaseAmount * rewardPercent / 100;
```

Apply `maxAmount` when present.

Fixed reward:

```ts
reward = fixedReward;
```

Return `null` when purchase amount is below `minPurchaseAmount`.

Round monetary results to two decimals.

Create:

```ts
calculateExpectedReward(
  offer: CashbackOffer,
  purchaseAmount: number
): number | null
```

---

## 13. Result groups

Do not render a flat list.

### Найкраще для вас

Requirements:

- user owns an eligible card;
- offer is applicable;
- offer is valid;
- automatic or activated.

Sort by:

1. expected reward when purchase amount exists;
2. cashback value;
3. search relevance.

### Доступно після підключення

Requirements:

- user owns eligible card;
- offer is valid and applicable;
- activation is required;
- offer is not marked as activated.

Show missing action.

### Вигідніше в інших банках

Requirements:

- user does not own an eligible card from that bank;
- offer matches;
- offer is valid;
- potential reward exceeds the best ready-to-use user offer.

When the user has no matching own-bank offers, show the best matching other-bank offers.

### Інші пропозиції

All remaining matches.

Collapsed by default.

---

## 14. Offer card

Show:

- bank logo;
- bank name;
- eligible cards;
- offer title;
- cashback value;
- expected cashback;
- activation badge;
- funding source;
- channel;
- cashback limit;
- minimum purchase;
- validity;
- verification date.

Details open in a Drawer, Sheet, Dialog, or expandable card.

Do not create a separate route.

Details include:

- description;
- merchants;
- categories;
- MCC;
- eligible cards;
- conditions;
- activation instructions;
- payment systems;
- source;
- verification date;
- MCC warning.

---

## 15. UI

Use mobile-first layout.

Mobile bottom navigation:

- Пошук
- Налаштування
- Архів

Desktop navigation may use top navigation.

Required badges:

- Автоматично
- Підключено
- Потрібно підключити
- Виберіть категорію
- Персональна пропозиція
- Потрібна реєстрація
- Власні кошти
- Кредитні кошти
- Онлайн
- Офлайн
- Дані перевірено

Support light and dark themes.

Use accessible controls and sufficient contrast.

---

## 16. PWA

Use `vite-plugin-pwa`.

Requirements:

- installable;
- standalone;
- offline app shell;
- cached local bank logos;
- cached bundled data;
- update prompt after a new deployment.

Use:

```ts
registerType: 'prompt'
```

Update message:

> Дані про кешбеки оновлено

Button:

> Оновити

Do not silently reload.

---

## 17. Data validation

Create:

```bash
npm run validate-data
```

Validate:

- duplicate IDs;
- missing bank references;
- missing card references;
- missing merchant references;
- missing category references;
- MCC format;
- invalid dates;
- `validFrom > validTo`;
- filename and period mismatch;
- offer ID missing period;
- invalid rewards;
- empty funding sources;
- empty channels;
- missing verification dates;
- contradictory automatic activation rules.

Validation errors must include:

- filename;
- entity ID;
- field;
- human-readable message.

Deployment must fail on validation errors.

---

## 18. npm scripts

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "typecheck": "tsc -b --pretty false",
    "lint": "eslint .",
    "validate-data": "tsx scripts/validate-data.ts"
  }
}
```

Do not add test scripts.

---

## 19. Initial sample data

Add sample data for:

- monobank;
- ПриватБанк;
- ПУМБ;
- Sense Bank.

Categories:

- products;
- pharmacies;
- fuel;
- restaurants;
- dry cleaning;
- electronics.

Merchants:

- KIMS;
- АТБ;
- WOG;
- ROZETKA.

Include examples of:

- automatic offer;
- manual offer;
- category-selection offer;
- personal offer;
- own-funds-only offer;
- own-and-credit offer.

Mark all sample data as demonstration data in README.

---

## 20. README

Document:

- project purpose;
- stack;
- setup;
- development commands;
- data structure;
- adding a bank;
- adding a card;
- adding a merchant;
- adding a category;
- creating a monthly offers file;
- validation;
- deployment;
- month rollover;
- localStorage keys;
- MVP limitations.

---

# Codex execution plan

Codex must not implement the entire application in one large task.

Work phase by phase.

After each phase:

1. summarize changed files;
2. run relevant validation commands;
3. report any open issues;
4. stop and wait for the next instruction.

Do not continue to the next phase automatically unless explicitly requested.

---

## Phase 1 — Project foundation

Goal:

Create the project skeleton and deployment foundation.

Tasks:

- initialize React + TypeScript + Vite;
- enable strict TypeScript;
- configure ESLint;
- configure Tailwind;
- configure shadcn/ui;
- configure path alias `@`;
- configure `createHashRouter`;
- create Search, Settings, and Archive placeholder pages;
- create responsive application layout;
- create mobile bottom navigation;
- create desktop navigation;
- configure GitHub Pages base path;
- create GitHub Actions deploy workflow;
- add initial README.

Acceptance:

- `npm run lint` passes;
- `npm run typecheck` passes;
- `npm run build` passes;
- all three routes work locally;
- deployment workflow exists.

Suggested Codex command:

> Read `CODEX_PROJECT_PLAN.md`. Implement only Phase 1. Do not implement later phases. Run lint, typecheck, and build. Summarize changes and stop.

---

## Phase 2 — Types, schemas, and sample data

Goal:

Create the typed data foundation.

Tasks:

- add TypeScript types;
- add Zod schemas;
- add banks.json;
- add cards.json;
- add categories.json;
- add merchants.json;
- add one sample monthly offers file;
- implement `validate-data.ts`;
- add `npm run validate-data`;
- document data editing in README.

Acceptance:

- sample data validates;
- invalid cross-references fail validation;
- period and filename mismatch fails;
- build still passes.

Suggested Codex command:

> Read `CODEX_PROJECT_PLAN.md`. Implement only Phase 2. Run validate-data, lint, typecheck, and build. Summarize changes and stop.

---

## Phase 3 — Date, monthly loader, and storage

Goal:

Implement monthly behavior and local preferences.

Tasks:

- implement `getPeriodKey`;
- implement Ukrainian month formatting;
- load monthly files through `import.meta.glob`;
- detect missing current-month data;
- implement user preferences repository;
- implement current-month preferences repository;
- validate localStorage through Zod;
- reset monthly activation state on month change;
- preserve selected banks and cards;
- handle focus and visibility month checks;
- expose hooks/services to UI.

Acceptance:

- current period uses local date;
- bank/card settings persist;
- month activation settings reset;
- corrupt storage does not crash;
- missing month is handled explicitly.

Suggested Codex command:

> Read `CODEX_PROJECT_PLAN.md`. Implement only Phase 3. Do not build the final settings UI yet. Run validation commands, summarize changes, and stop.

---

## Phase 4 — Settings page

Goal:

Build bank, card, and current-month activation settings.

Tasks:

- bank selection;
- card selection grouped by bank;
- current-month offers grouped by bank;
- automatic offer read-only status;
- manual activation controls;
- personal offer unavailable state;
- current month heading;
- monthly setup banner;
- empty states.

Acceptance:

- selected banks persist;
- selected cards persist;
- current-month statuses persist;
- automatic offers require no storage record;
- previous-month statuses are not reused.

Suggested Codex command:

> Read `CODEX_PROJECT_PLAN.md`. Implement only Phase 4. Run lint, typecheck, validate-data, and build. Summarize changes and stop.

---

## Phase 5 — Search engine and evaluation

Goal:

Implement non-UI business logic for searching and evaluating offers.

Tasks:

- MiniSearch index;
- normalization;
- merchant and category alias matching;
- exact MCC matching;
- offer applicability;
- card ownership checks;
- activation status;
- expected cashback;
- result grouping;
- sorting.

Acceptance:

- KIMS is found by Kims, Кімс, Кимс, хімчистка, and 7216;
- own/credit filters work;
- online/offline filters work;
- automatic and activated states differ correctly;
- other-bank offers are grouped correctly.

Suggested Codex command:

> Read `CODEX_PROJECT_PLAN.md`. Implement only Phase 5. Focus on reusable business logic, not final UI polish. Run all validation commands, summarize changes, and stop.

---

## Phase 6 — Search page UI

Goal:

Build the main user experience.

Tasks:

- search input;
- purchase amount;
- filters;
- current month heading;
- grouped results;
- offer cards;
- offer details drawer;
- no-results state;
- no-selected-bank state;
- missing-current-month-data state;
- responsive mobile-first design.

Acceptance:

- search is usable on mobile;
- results are not shown as one flat list;
- user offers appear before other-bank offers;
- expected cashback is shown when amount is entered;
- details open without a separate route.

Suggested Codex command:

> Read `CODEX_PROJECT_PLAN.md`. Implement only Phase 6. Run validation commands, summarize changes, and stop.

---

## Phase 7 — Archive

Goal:

Build historical cashback browsing.

Tasks:

- load all monthly JSON files;
- sort periods descending;
- archive filters;
- bank/category/merchant filtering;
- activation mode filtering;
- funding source and channel filtering;
- offer details drawer;
- empty states.

Acceptance:

- archive does not depend on user activation settings;
- past months remain available;
- current month may also be viewed;
- filters work.

Suggested Codex command:

> Read `CODEX_PROJECT_PLAN.md`. Implement only Phase 7. Run validation commands, summarize changes, and stop.

---

## Phase 8 — PWA and release polish

Goal:

Finish installability, offline support, and update flow.

Tasks:

- configure vite-plugin-pwa;
- add manifest;
- add local icons;
- cache app shell and static assets;
- add update prompt;
- verify GitHub Pages base path;
- improve loading and error states;
- verify light/dark themes;
- complete README;
- verify GitHub Actions.

Acceptance:

- PWA is installable;
- routes work after installation;
- app shell works offline;
- update prompt appears after deployment;
- GitHub Pages deploy succeeds.

Suggested Codex command:

> Read `CODEX_PROJECT_PLAN.md`. Implement only Phase 8. Run lint, typecheck, validate-data, and build. Summarize changes and stop.

---

# Global Codex rules

For every phase:

- read this file before making changes;
- implement only the requested phase;
- do not add unnecessary dependencies;
- do not add tests;
- do not add a backend;
- do not add extra pages;
- do not redesign data models without explaining why;
- use strict TypeScript;
- do not use `any`;
- keep business logic outside presentational components;
- keep GitHub Pages compatibility;
- preserve previously completed functionality;
- update README when setup or architecture changes;
- run the relevant commands before stopping.

When requirements are ambiguous, prefer the simplest MVP-compatible implementation.
