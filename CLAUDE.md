# SPENT — Claude Code Guide

> Notes-first expense tracker for Filipinos, powered by AI.
> App name: **Spent** | Repo/project folder: **Fourplay**

---

## Project Overview

Spent is a mobile expense tracker (iOS + Android) built with Expo/React Native. The core UX is a
notes-style input — users type naturally ("jollibee 150, grab 90") and AI parses everything
invisibly. Built specifically for Filipino context: GCash/Maya, Tagalog-English mixed input, local
merchants, paycheck-based budgeting.

**Pricing:** Free tier + Pro at ₱149/month | ₱999/year | ₱2,499 lifetime (launch only)

---

## Tech Stack

| Layer | Tool | Notes |
|---|---|---|
| Framework | Expo SDK 54 + React Native 0.81.5 | New Architecture enabled |
| Routing | Expo Router v6 | File-based, typed routes |
| Language | TypeScript | Strict mode |
| Styling | NativeWind v4 (Tailwind for RN) | To be installed |
| State | Zustand | To be installed |
| Backend | Convex | Real-time DB + Actions (server-side) + File Storage |
| Auth | Clerk | To be installed — handles auth for Convex |
| Local storage | react-native-mmkv | To be installed — fast key-value, offline cache |
| AI (dev) | Google Gemini Flash | Free tier, zero cost during development |
| AI (prod parsing) | GPT-4o mini | Fast, cheap, structured extraction |
| AI (complex) | Claude (Anthropic SDK) | Conversational assistant, personality analysis |
| AI wrapper | Model-agnostic service layer | Swap providers without touching app code |
| Subscriptions | RevenueCat SDK | To be installed — handles iOS + Android billing |
| Animations | react-native-reanimated v4 | Already installed |
| Gestures | react-native-gesture-handler | Already installed |
| Receipt scan | expo-camera | To be installed |
| Voice input | expo-av + expo-speech | To be installed |
| Fuzzy matching | fuse.js | To be installed |
| Date utilities | dayjs | To be installed |
| Icons | @expo/vector-icons | Already installed |

---

## Planned Packages to Install

```bash
# Core
npx expo install nativewind tailwindcss zustand react-native-mmkv

# Backend + Auth
npm install convex @clerk/clerk-expo

# AI
npm install @anthropic-ai/sdk openai @google/generative-ai

# Subscriptions
npx expo install react-native-purchases

# Media
npx expo install expo-camera expo-av expo-speech expo-image-picker

# Utilities
npm install fuse.js dayjs

# RevenueCat
npx expo install react-native-purchases
```

---

## File & Folder Structure

```
Fourplay/
├── app/                          # Expo Router — all screens live here
│   ├── _layout.tsx               # Root layout (fonts, splash, auth gate)
│   ├── (auth)/                   # Unauthenticated screens
│   │   ├── _layout.tsx
│   │   ├── sign-in.tsx
│   │   ├── sign-up.tsx
│   │   └── onboarding.tsx        # Payday setup, first budget, first account
│   └── (app)/                    # Authenticated screens
│       ├── _layout.tsx           # Bottom tab navigator
│       ├── (tabs)/
│       │   ├── _layout.tsx       # Tab bar config
│       │   ├── index.tsx         # Dashboard (Home) — Safe to Spend hero
│       │   ├── accounts.tsx      # Accounts & wallets
│       │   ├── budgets.tsx       # Per-category budgets
│       │   ├── insights.tsx      # Weekly recap, personality, analytics
│       │   └── settings.tsx      # Profile, plan, preferences
│       ├── log.tsx               # Logging modal — opened by the + FAB
│       ├── subscriptions.tsx     # Subscriptions tracker
│       ├── goals.tsx             # Savings goals
│       ├── ai-chat.tsx           # Conversational AI assistant (Pro)
│       ├── transaction/
│       │   └── [id].tsx          # Transaction detail / edit
│       └── account/
│           └── [id].tsx          # Account detail / history
│
├── components/                   # Reusable UI components
│   ├── ui/                       # Primitives (Button, Card, Input, Badge, etc.)
│   ├── dashboard/                # Dashboard-specific components
│   │   ├── hero-card.tsx         # Safe to Spend + budget ring
│   │   ├── insight-nudge.tsx     # Daily AI insight card
│   │   └── recent-feed.tsx       # Last 5 transactions
│   ├── logging/                  # Logging modal components
│   │   ├── text-input.tsx        # Notes-style text field
│   │   ├── voice-input.tsx       # Mic button + transcription
│   │   ├── receipt-scanner.tsx   # Camera + OCR
│   │   └── ai-preview.tsx        # Parsed result preview before confirming
│   ├── transactions/
│   │   └── transaction-row.tsx
│   ├── budgets/
│   │   └── budget-progress-bar.tsx
│   ├── subscriptions/
│   │   └── subscription-row.tsx
│   ├── insights/
│   │   ├── weekly-recap-card.tsx  # Screenshot-worthy shareable card
│   │   ├── personality-card.tsx
│   │   └── spending-chart.tsx
│   └── shared/
│       ├── pill-navbar.tsx        # Floating bottom nav with centered +
│       ├── pro-gate.tsx           # Paywall wrapper for Pro features
│       └── pending-indicator.tsx  # Offline "pending" badge
│
├── lib/                          # Core business logic — no UI
│   ├── ai/
│   │   ├── index.ts              # Model-agnostic wrapper (swap providers here)
│   │   ├── parse-entry.ts        # Main entry parsing orchestrator
│   │   ├── providers/
│   │   │   ├── gemini.ts         # Gemini Flash (dev)
│   │   │   ├── openai.ts         # GPT-4o mini (prod parsing)
│   │   │   └── claude.ts         # Claude (conversational + personality)
│   │   └── prompts/
│   │       ├── parse-expense.ts  # Structured extraction prompt
│   │       └── chat-assistant.ts # Conversational AI system prompt
│   ├── parsers/
│   │   ├── tier1-local.ts        # Local rule-based parser (no API, ~50-60% coverage)
│   │   ├── tier2-cache.ts        # Global + personal cache lookup
│   │   └── tier3-ai.ts           # AI fallback (Tier 3 — last resort)
│   ├── cache/
│   │   ├── global-cache.ts       # Convex merchant_cache queries
│   │   ├── personal-cache.ts     # Per-user pattern memory (MMKV + Convex)
│   │   └── fuzzy.ts              # Fuse.js fuzzy matching over cache
│   ├── merchants/
│   │   └── seed.ts               # 100+ pre-seeded Filipino merchants dict
│   ├── offline/
│   │   └── queue.ts              # Offline entry queue — save raw, process on reconnect
│   ├── subscriptions/
│   │   └── detector.ts           # Auto-detect recurring charges from history
│   └── notifications/
│       └── triggers.ts           # Pattern-based notification logic
│
├── stores/                       # Zustand global state
│   ├── user-store.ts             # Auth, profile, plan (free/pro), payday config
│   ├── transaction-store.ts      # Transactions list, pending queue
│   ├── account-store.ts          # Accounts/wallets + balances
│   ├── budget-store.ts           # Category budgets + progress
│   ├── subscription-store.ts     # Subscriptions list
│   └── goal-store.ts             # Savings goals
│
├── hooks/                        # Custom React hooks
│   ├── use-parse-entry.ts        # Triggers the tier 1→2→3 parsing pipeline
│   ├── use-safe-to-spend.ts      # Computes the hero number
│   ├── use-budget-progress.ts    # % used per category
│   ├── use-offline-sync.ts       # Watches connectivity, flushes pending queue
│   ├── use-subscription-detect.ts
│   ├── use-pro.ts                # Checks if user is Pro (RevenueCat)
│   └── use-color-scheme.ts       # Already exists
│
├── types/                        # TypeScript types & interfaces
│   ├── transaction.ts
│   ├── account.ts
│   ├── budget.ts
│   ├── subscription.ts
│   ├── goal.ts
│   ├── merchant.ts
│   └── ai.ts                     # ParsedEntry, AIResponse, etc.
│
├── constants/
│   ├── theme.ts                  # Already exists — extend with Spent colors
│   ├── categories.ts             # Default categories + icons + colors
│   └── merchants-seed.ts         # Pre-seeded 100+ merchant lookup table
│
├── assets/
│   └── images/                   # Already exists
│
├── scripts/
│   └── reset-project.js          # Already exists
│
├── convex/                       # Convex backend — schema, queries, mutations, actions
│   ├── schema.ts                 # Table definitions (typed, no migrations needed)
│   ├── transactions.ts           # Queries + mutations for transactions
│   ├── accounts.ts
│   ├── budgets.ts
│   ├── subscriptions.ts
│   ├── goals.ts
│   ├── profiles.ts
│   ├── merchantCache.ts          # Global merchant cache queries
│   └── actions/
│       ├── parseEntry.ts         # Server-side AI parsing action (API keys safe here)
│       └── weeklyRecap.ts        # Weekly recap generation action
│
├── app.json
├── package.json
├── tsconfig.json
├── tailwind.config.js            # To be created for NativeWind
└── CLAUDE.md                     # This file
```

---

## Database Schema (Convex)

All tables defined in `convex/schema.ts` using Convex's `defineSchema` + `defineTable`. Types are auto-generated and fully typed end-to-end — no migrations, no SQL.

### `profiles`
| Field | Type | Notes |
|---|---|---|
| clerkId | string | From Clerk auth (indexed) |
| displayName | string | |
| currency | string | Default 'PHP' |
| paydayDay | number | Day of month (e.g., 15, 30) |
| paydayType | string | 'monthly' \| 'semi-monthly' \| 'custom' |
| plan | string | 'free' \| 'pro' |
| partnerId | Id\<'profiles'\> | Optional — shared log feature |

### `accounts`
| Field | Type | Notes |
|---|---|---|
| userId | Id\<'profiles'\> | |
| name | string | 'GCash', 'BDO', 'Cash', etc. |
| type | string | 'wallet' \| 'savings' \| 'credit' \| 'cash' |
| balance | number | User-set, decremented on spend |
| currency | string | Default 'PHP' |
| isDefault | boolean | |

### `transactions`
| Field | Type | Notes |
|---|---|---|
| userId | Id\<'profiles'\> | |
| rawText | string | Original user input, never mutated |
| merchant | string | Parsed merchant name |
| category | string | Parsed category |
| amount | number | Total amount (qty × unit_price) |
| quantity | number | Default 1 |
| accountId | Id\<'accounts'\> | |
| date | number | Unix timestamp — user-specified or today |
| status | string | 'parsed' \| 'pending' (offline) |
| parseTier | number | 1, 2, or 3 — which tier resolved it |
| notes | string | Optional extra context |

### `budgets`
| Field | Type | Notes |
|---|---|---|
| userId | Id\<'profiles'\> | |
| category | string | Matches transaction.category |
| limitAmount | number | |
| periodStart | number | Unix timestamp |
| periodEnd | number | Unix timestamp |

### `subscriptions`
| Field | Type | Notes |
|---|---|---|
| userId | Id\<'profiles'\> | |
| name | string | |
| amount | number | |
| frequency | string | 'monthly' \| 'weekly' \| 'yearly' |
| nextDue | number | Unix timestamp |
| status | string | 'active' \| 'paused' |
| autoDetected | boolean | True if detected from transaction history |

### `savingsGoals`
| Field | Type | Notes |
|---|---|---|
| userId | Id\<'profiles'\> | |
| name | string | 'Siargao Trip', etc. |
| targetAmount | number | |
| targetDate | number | Unix timestamp |
| currentAmount | number | Manually updated or computed |

### `merchantCache` (Global)
| Field | Type | Notes |
|---|---|---|
| rawInput | string | Normalized input (lowercase, trimmed) — indexed |
| canonicalName | string | 'Jollibee', 'Grab', etc. |
| category | string | |
| priceMin | number | Typical price range low |
| priceMax | number | Typical price range high |
| hitCount | number | Times this was used — grows with usage |

### `personalCache` (Per-user)
| Field | Type | Notes |
|---|---|---|
| userId | Id\<'profiles'\> | |
| rawInput | string | |
| merchantCacheId | Id\<'merchantCache'\> | |
| defaultAccountId | Id\<'accounts'\> | |
| hitCount | number | Auto-fill after 3 hits |
| lastUsed | number | Unix timestamp |

---

## AI Parsing Pipeline

Every log entry flows through three tiers in order. Short-circuits as soon as it resolves.

```
User Input
    │
    ▼
[Tier 1 — Local Parser]
  Rule-based dictionary + regex
  Handles: explicit amounts + known keywords
  Cost: ₱0 | Speed: <1ms | Coverage: ~50-60%
    │ no match
    ▼
[Tier 2 — Cache Lookup]
  Personal cache (MMKV) → Global cache (Convex)
  Fuzzy match via Fuse.js (handles typos/abbreviations)
  Cost: ₱0 | Speed: <50ms | Coverage: ~20-30%
    │ no match
    ▼
[Tier 3 — AI Call]
  Dev: Gemini Flash | Prod: GPT-4o mini
  Structured extraction → JSON output
  Result saved back to global + personal cache
  Cost: ~₱0.001-0.003 | Coverage: ~10-20%
    │
    ▼
ParsedEntry { merchant, category, amount, quantity, date, account }
    │
    ▼
AI Preview shown to user → user confirms → saved to DB
```

**Offline flow:** If no connectivity, entry is saved as raw_text with `status: 'pending'`.
On reconnect, `use-offline-sync.ts` flushes the queue through the same pipeline.

---

## Default Categories

```ts
Food | Transport | Groceries | Coffee | Shopping | Bills | Health |
Entertainment | Subscriptions | Transfer | Savings | Other
```

Each category has a fixed color and icon defined in `constants/categories.ts`.

---

## Feature → Screen Mapping

| Feature | Screen / Component |
|---|---|
| Safe to Spend hero | `(tabs)/index.tsx` → `dashboard/hero-card.tsx` |
| Log expense (+) | `log.tsx` (modal) |
| Voice log | `logging/voice-input.tsx` |
| Receipt scan | `logging/receipt-scanner.tsx` |
| AI preview before confirm | `logging/ai-preview.tsx` |
| Accounts & wallets | `(tabs)/accounts.tsx` |
| Per-category budgets | `(tabs)/budgets.tsx` |
| Weekly recap card | `(tabs)/insights.tsx` → `insights/weekly-recap-card.tsx` |
| Spending personality | `(tabs)/insights.tsx` → `insights/personality-card.tsx` |
| Subscriptions tracker | `subscriptions.tsx` |
| Savings goals | `goals.tsx` |
| Conversational AI (Pro) | `ai-chat.tsx` |
| Transaction detail/edit | `transaction/[id].tsx` |
| Settings | `(tabs)/settings.tsx` |

---

## Free vs Pro Gates

All Pro-gated features are wrapped in `components/shared/pro-gate.tsx`.
Use `hooks/use-pro.ts` to check status via RevenueCat.

| Feature | Free | Pro |
|---|---|---|
| Expense logging (text/voice/photo) | ✓ | ✓ |
| 30-day transaction history | ✓ | — |
| Unlimited history | — | ✓ |
| Single account | ✓ | — |
| Multiple accounts | — | ✓ |
| Basic monthly summary | ✓ | — |
| AI weekly insights + shareable card | — | ✓ |
| Subscriptions tracker | — | ✓ |
| Per-category budget tracking | — | ✓ |
| Receipt photo scanning | — | ✓ |
| CSV export | — | ✓ |
| Spending personality | — | ✓ |
| Shared expenses / couples mode | — | ✓ |
| Conversational AI assistant | — | ✓ |
| Savings goals | — | ✓ |
| Year-end Wrapped card | — | ✓ |

---

## Notification Triggers

All notifications are pattern-based, never schedule-based. Logic lives in
`lib/notifications/triggers.ts`.

| Trigger | Condition |
|---|---|
| Budget warning | Category reaches 80% of limit mid-period |
| Subscription due | Day before `next_due` date |
| Weekly recap | Every Sunday morning |
| Log nudge | No entry in 24h during user's typical active hours |
| Payday reminder | Day after payday — review + reset |
| Goal at risk | Spending pace threatens a savings goal |
| Unused sub | Subscription has no usage logs for 4+ weeks |

---

## Conventions & Rules

### File naming
- **Screens:** kebab-case (`ai-chat.tsx`, `transaction/[id].tsx`)
- **Components:** kebab-case files, PascalCase exports (`hero-card.tsx` → `export function HeroCard`)
- **Hooks:** camelCase with `use` prefix (`use-safe-to-spend.ts`)
- **Stores:** camelCase with `-store` suffix (`transaction-store.ts`)
- **Lib modules:** kebab-case (`parse-entry.ts`)

### TypeScript
- All types defined in `types/` — never inline complex types in components
- Use `interface` for object shapes, `type` for unions/primitives
- Avoid `any` — use `unknown` and narrow properly

### State management
- Zustand stores for global state
- Local component state (`useState`) for UI-only state (modal open, input value)
- React Query / SWR is **not** used — Convex's `useQuery` is reactive by default (auto-updates on data change)

### AI calls
- Never call AI providers directly from components or stores
- Always go through `lib/ai/index.ts` (model-agnostic wrapper)
- All AI calls are server-side via Convex Actions in production (API keys never in app bundle)

### Styling
- NativeWind (Tailwind) for all styling
- No inline `StyleSheet.create` except for dynamic/animated values
- Dark mode handled via Tailwind `dark:` variants
- Spent brand colors defined in `tailwind.config.js` and `constants/theme.ts`

### Offline-first
- Always optimistic-update the local Zustand store first
- Convex mutations sync in the background automatically
- If offline, queue in MMKV and flush via Convex mutation on reconnect

### Security
- All Convex queries and mutations check `ctx.auth` (Clerk identity) — users can only access their own data
- API keys (OpenAI, Anthropic, Gemini) live only in Convex Action environment variables
- RevenueCat handles all billing — never store payment info locally

---

## Build & Run

```bash
# Install dependencies
npm install

# Start dev server
npx expo start

# iOS
npx expo start --ios

# Android
npx expo start --android

# Run linter
npm run lint
```

---

## Environment Variables

Create `.env.local` (never commit):

```env
EXPO_PUBLIC_CONVEX_URL=
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=
EXPO_PUBLIC_REVENUECAT_IOS_KEY=
EXPO_PUBLIC_REVENUECAT_ANDROID_KEY=
```

Server-side only (Convex Action env vars — set via `npx convex env set`, never in app):
```
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
GEMINI_API_KEY=
CLERK_SECRET_KEY=
```

---

## Roadmap Phases

| Version | Focus | Key Work |
|---|---|---|
| v1.0 | Launch | Core logging, dashboard, accounts, budgets, subscriptions, basic insights, free/pro tiers |
| v1.1 | Retention | Weekly recap card, spending personality, Year-end Wrapped, couples/shared log |
| v1.2 | Intelligence | Conversational AI assistant, "what if" calculator, savings goals |
| v1.3 | Integration | GCash API auto-import, Maya integration, PDF bank statement parsing |
| v2.0 | Platform | Credit score education, BIR reporting for freelancers, investment tracking, corporate dashboard |

---

## Notes for Claude

- The project folder is named `Fourplay` but the app is named `Spent`
- The app targets Filipino users — always consider local context: GCash, Maya, Jollibee, Tagalog-English
- The **core UX bet** is that logging must feel like texting. Never add friction to the log flow
- Tier 1 local parser is critical for cost control — expand the seed dictionary aggressively
- The `raw_text` field on transactions is sacred — never mutate it, it's the user's original words
- All AI features behind the Pro gate must gracefully degrade (show paywall, not crash)
- NativeWind is preferred over StyleSheet — keep styling colocated with components
