# MONKE — Claude Code Guide

> Notes-first expense tracker for Filipinos, powered by AI.
> App name: **Monke** | Repo/project folder: **Fourplay**

---

## Project Overview

Monke is a mobile expense tracker built with Expo/React Native. The core UX is a notes-style input
— users type naturally ("jollibee 150, grab 90") and AI parses everything invisibly. Built
specifically for Filipino context: GCash/Maya, Tagalog-English mixed input, local merchants,
paycheck-based budgeting.

**Platform priority: Android (Play Store) first.** Launching on Google Play first — $25 one-time fee, faster review, less strict. iOS App Store comes after (needs $99/year Apple Developer account). iOS-specific features (widget, SF Symbols) are deferred to v1.1+.

**Architecture: Local-first, Convex for AI only.** No sign-in required. Data lives entirely on-device in MMKV. Convex is used only as a serverless backend for AI API calls (e.g. `parseEntry` action calls Groq server-side so the key is never in the app bundle). No data sync to Convex.

**Pricing: Paid upfront.** App is a premium paid download on Play Store / App Store — no in-app purchases, no free tier. All users who download it are pro. `use-pro.ts` hardcodes `isPro: true`.

---

## Current Status (as of 2026-04-01)

**Code-complete. Pending Play Store submission.**

| Area                                                                                                           | Status                                            |
| -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| All screens (dashboard, accounts, subscriptions, insights, onboarding, modal, history, settings, ai-chat)      | Done                                              |
| 3-tier parsing pipeline (Tier 1 local rules, Tier 2 cache, Tier 3 Groq)                                        | Done                                              |
| All Zustand stores + MMKV persistence                                                                          | Done                                              |
| Convex Actions (parseEntry, weeklyRecap) — Groq key server-side                                                | Done                                              |
| Notification triggers logic                                                                                    | Done                                              |
| Privacy policy + Terms pages                                                                                   | Done                                              |
| `use-pro.ts` hardcodes `isPro: true` — paid upfront, no in-app purchases                                       | Done                                              |
| Google Play Console account ($25 one-time)                                                                     | **TODO — needed for submission**                  |
| Play Store listing (screenshots, description, feature graphic)                                                 | **TODO — needed for submission**                  |
| Content rating questionnaire                                                                                   | **TODO — required by Play Store**                 |
| Production EAS build + Play Store submission                                                                   | **TODO — final step**                             |
| RevenueCat                                                                                                     | Removed — app is paid upfront, no in-app purchase |
| Convex data sync / anonymous UUID                                                                              | Removed — Convex is API-only (AI calls)           |
| Clerk auth                                                                                                     | Deferred to v1.3                                  |
| iOS App Store                                                                                                  | Deferred — needs $99/year Apple Developer account |
| iOS widget                                                                                                     | Deferred to v1.1                                  |

---

## Tech Stack

| Layer             | Tool                                       | Notes                                                                                           |
| ----------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Framework         | Expo SDK 54 + React Native 0.81.5          | New Architecture enabled                                                                        |
| Routing           | Expo Router v6                             | File-based, typed routes                                                                        |
| Language          | TypeScript                                 | Strict mode                                                                                     |
| Styling           | StyleSheet (current) → NativeWind v4 later | Tailwind for RN                                                                                 |
| State             | Zustand                                    | Installed                                                                                       |
| Primary storage   | react-native-mmkv                          | Fast key-value — main data store for all local users                                            |
| Backend           | Convex                                     | API-only — serverless functions for AI calls (Groq key server-side). No data sync. Team: fourpixels, project: monke |
| Auth              | Clerk                                      | Removed for v1.0 — deferred to v1.3                                                            |
| AI (dev)          | Groq                                       | Current dev provider — API key set in Convex env vars                                           |
| AI (prod parsing) | GPT-4o mini                                | Fast, cheap, structured extraction                                                              |
| AI (complex)      | Claude (Anthropic SDK)                     | Conversational assistant, personality analysis                                                  |
| AI wrapper        | Model-agnostic service layer               | Swap providers without touching app code                                                        |
| Subscriptions     | ~~RevenueCat~~                             | Removed — app is paid upfront on Play Store / App Store, no in-app purchases                    |
| Animations        | react-native-reanimated v4                 | Already installed                                                                               |
| Gestures          | react-native-gesture-handler               | Already installed                                                                               |
| Receipt scan      | expo-camera                                | Already installed                                                                               |
| Voice input       | expo-audio                                 | Already installed                                                                               |
| Fuzzy matching    | fuse.js                                    | Installed                                                                                       |
| Date utilities    | dayjs                                      | Installed                                                                                       |
| Icons             | @expo/vector-icons                         | Already installed                                                                               |
| iOS Widget        | react-native-widgetkit + App Groups        | Requires EAS dev build                                                                          |

---

## Data Architecture

### Data flow

```
User logs expense
    │
    ▼
MMKV (on-device) ← sole source of truth
    │
    ▼ (for AI parsing only)
Convex Action → Groq API (key never leaves server)
    │
    ▼
ParsedEntry returned to app → saved to MMKV
```

No cloud data storage in v1.0. Convex is only invoked for AI parsing calls.

---

## Packages Status

```bash
# INSTALLED
zustand, react-native-mmkv           # State + storage
convex                               # Serverless backend — AI calls only (parseEntry, weeklyRecap)
fuse.js, dayjs                       # Utilities
expo-notifications                   # Push notifications

# REMOVED
@clerk/clerk-expo                    # Removed for v1.0 — deferred to v1.3
@react-native-voice/voice            # Removed — caused Android build failure (old support lib)
react-native-purchases               # Removed — app is paid upfront, no in-app purchases

# STILL TO INSTALL (when needed)
npm install @anthropic-ai/sdk openai # AI SDKs (when needed for prod)
npm install react-native-widgetkit   # iOS Widget (EAS build only, v1.1)

# NOTE: Groq API key lives in Convex env vars — never in app bundle
```

---

## File & Folder Structure

```
Fourplay/
├── app/                          # Expo Router — all screens live here
│   ├── _layout.tsx               # Root layout (splash, onboarding gate)
│   ├── onboarding.tsx            # 4-step onboarding (name, budget, notifs, pro upsell)
│   ├── modal.tsx                 # Log expense/income modal (+  FAB)
│   ├── settings.tsx              # Profile, plan, preferences
│   ├── history.tsx               # Full transaction history with search + edit
│   └── (tabs)/
│       ├── _layout.tsx           # Tab bar config
│       ├── index.tsx             # Dashboard — Safe to Spend hero
│       ├── accounts.tsx          # Accounts & wallets
│       ├── insights.tsx          # Weekly recap, personality, analytics
│       └── subscriptions.tsx     # Subscriptions tracker
│       # budgets.tsx — NOT YET CREATED (budget editing lives in dashboard for now)
│       # settings.tsx — lives at app/settings.tsx (root), not in tabs
│
├── components/                   # Reusable UI components
│   ├── ui/                       # Primitives (Button, Card, Input, Badge, etc.)
│   ├── shared/
│   │   ├── floating-tab-bar.tsx  # Floating bottom nav with centered +
│   │   └── pro-gate.tsx          # Paywall wrapper for Pro features
│   │   # pending-indicator.tsx — NOT YET CREATED
│
├── lib/                          # Core business logic — no UI
│   ├── ai/
│   │   ├── index.ts              # Model-agnostic wrapper
│   │   ├── parse-entry.ts        # Main entry parsing orchestrator
│   │   ├── insights.ts           # Weekly recap generation (stub)
│   │   ├── providers/
│   │   │   └── groq.ts           # Current dev provider (llama-3.1-8b-instant)
│   │   │   # openai.ts, claude.ts, gemini.ts — NOT YET CREATED
│   │   └── prompts/
│   │       ├── parse-expense.ts
│   │       └── insights.ts
│   ├── parsers/
│   │   ├── tier1-local.ts        # Rule-based dictionary + regex (~50-60% coverage)
│   │   ├── tier2-cache.ts        # MMKV personal cache + Fuse.js fuzzy match
│   │   └── tier3-ai.ts           # AI fallback (last resort)
│   ├── storage/
│   │   ├── mmkv.ts               # MMKV instance + typed helpers
│   │   ├── transactions.ts       # CRUD for local transactions
│   │   ├── accounts.ts
│   │   ├── budgets.ts
│   │   └── subscriptions.ts
│   ├── merchants/
│   │   └── seed.ts               # 100+ pre-seeded Filipino merchants dict
│   ├── sync/
│   │   └── convex-sync.ts        # Background sync for all users (MMKV → Convex)
│   ├── subscriptions/
│   │   └── detector.ts           # Auto-detect recurring charges from history
│   ├── widget/
│   │   └── update.ts             # Push Safe to Spend + recent txs to iOS widget — NOT YET CREATED
│   └── notifications/
│       └── triggers.ts           # Pattern-based notification logic
│
├── stores/                       # Zustand global state
│   ├── user-store.ts             # Profile, plan (free/pro), payday config
│   ├── transaction-store.ts      # Transactions list, persisted to MMKV
│   ├── account-store.ts          # Accounts + balances
│   ├── budget-store.ts           # Category budgets + progress
│   └── subscription-store.ts
│
├── hooks/
│   ├── use-parse-entry.ts        # Tier 1→2→3 parsing pipeline
│   ├── use-safe-to-spend.ts      # Computes the hero number
│   ├── use-budget-progress.ts    # % used per category
│   ├── use-pro.ts                # Checks RevenueCat entitlement
│   └── use-color-scheme.ts
│
├── types/
│   ├── transaction.ts
│   ├── account.ts
│   ├── budget.ts
│   ├── subscription.ts
│   ├── merchant.ts
│   └── ai.ts                     # ParsedEntry, AIResponse, etc.
│
├── constants/
│   ├── theme.ts                  # Brand colors, radius, shadow tokens
│   ├── categories.ts             # Default categories + icons + colors
│   └── merchants-seed.ts         # Pre-seeded 100+ merchant lookup table
│
├── convex/                       # Convex backend — Pro/sync users only
│   ├── schema.ts
│   ├── transactions.ts
│   ├── accounts.ts
│   ├── budgets.ts
│   ├── subscriptions.ts
│   ├── profiles.ts
│   ├── merchantCache.ts          # Global merchant cache (improves Tier 2 for all)
│   # actions/ — NOT YET CREATED (parseEntry.ts + weeklyRecap.ts needed — security blocker)
│
│   # ios/MonkeWidget/ — NOT YET CREATED (requires EAS dev build)
│
├── app.json
├── package.json
├── tsconfig.json
└── CLAUDE.md
```

---

## Database Schema (Convex — Pro/sync users only)

Local users use MMKV with the same shape. Convex is the sync target, not the source of truth.

### `profiles`

| Field       | Type   | Notes                                   |
| ----------- | ------ | --------------------------------------- |
| clerkId     | string | From Clerk auth (indexed)               |
| displayName | string |                                         |
| currency    | string | Default 'PHP'                           |
| paydayDay   | number | Day of month                            |
| paydayType  | string | 'monthly' \| 'semi-monthly' \| 'custom' |
| plan        | string | 'free' \| 'pro'                         |

### `accounts`

| Field     | Type             | Notes                          |
| --------- | ---------------- | ------------------------------ |
| userId    | Id\<'profiles'\> |                                |
| name      | string           | 'GCash', 'BDO', 'Cash', etc.   |
| balance   | number           | User-set, decremented on spend |
| color     | string           | Hex color                      |
| isDefault | boolean          |                                |

### `transactions`

| Field     | Type             | Notes                              |
| --------- | ---------------- | ---------------------------------- |
| userId    | Id\<'profiles'\> |                                    |
| rawText   | string           | Original user input, never mutated |
| merchant  | string           | Parsed merchant name               |
| category  | string           | Parsed category                    |
| amount    | number           |                                    |
| type      | string           | 'expense' \| 'income'              |
| accountId | Id\<'accounts'\> |                                    |
| date      | number           | Unix timestamp                     |
| status    | string           | 'parsed' \| 'pending'              |
| parseTier | number           | 1, 2, or 3                         |
| notes     | string           | Optional                           |

### `budgets`

| Field       | Type             | Notes          |
| ----------- | ---------------- | -------------- |
| userId      | Id\<'profiles'\> |                |
| category    | string           |                |
| limitAmount | number           |                |
| periodStart | number           | Unix timestamp |
| periodEnd   | number           | Unix timestamp |

### `subscriptions`

| Field        | Type             | Notes                             |
| ------------ | ---------------- | --------------------------------- |
| userId       | Id\<'profiles'\> |                                   |
| name         | string           |                                   |
| amount       | number           |                                   |
| frequency    | string           | 'monthly' \| 'weekly' \| 'yearly' |
| nextDue      | number           | Unix timestamp                    |
| status       | string           | 'active' \| 'paused'              |
| autoDetected | boolean          |                                   |

### `merchantCache` (Global — benefits all users via Tier 2)

| Field         | Type   | Notes                    |
| ------------- | ------ | ------------------------ |
| rawInput      | string | Normalized, indexed      |
| canonicalName | string | 'Jollibee', 'Grab', etc. |
| category      | string |                          |
| priceMin      | number |                          |
| priceMax      | number |                          |
| hitCount      | number |                          |

---

## AI Parsing Pipeline

```
User Input
    │
    ▼
[Tier 1 — Local Parser]
  Rule-based dictionary + regex (MMKV)
  Cost: ₱0 | Speed: <1ms | Coverage: ~50-60%
    │ no match
    ▼
[Tier 2 — Cache Lookup]
  Personal MMKV cache → Global Convex cache
  Fuzzy match via Fuse.js
  Cost: ₱0 | Speed: <50ms | Coverage: ~20-30%
    │ no match
    ▼
[Tier 3 — AI Call]
  Dev: Gemini Flash | Prod: GPT-4o mini
  Via Convex Action (API keys server-side only)
  Result cached back to MMKV + Convex
  Cost: ~₱0.001-0.003 | Coverage: ~10-20%
    │
    ▼
ParsedEntry { merchant, category, amount, type, date, account }
    │
    ▼
AI Preview shown → user confirms → saved to MMKV (+ Convex if Pro)
    │
    ▼
Widget updated via App Groups
```

---

## iOS Widget

A native Swift widget extension showing the user's **Safe to Spend** number and last 3 transactions — updated every time the user logs an entry.

**Sizes:** Small (just Safe to Spend amount) + Medium (amount + recent 3 txs)

**Data flow:** App writes to a shared App Group UserDefaults key after every log → widget reads on next refresh

**Requirements:**

- EAS dev build (not compatible with Expo Go)
- App Groups entitlement in `app.json`
- `react-native-widgetkit` or native Swift extension

**Implementation:** `lib/widget/update.ts` writes serialized data to App Groups after every successful log. Swift extension reads it and renders.

---

## Default Categories

```ts
(Food & Dining) |
  Transport |
  Groceries |
  Coffee |
  Shopping |
  Bills |
  Health |
  Entertainment |
  Subscriptions |
  Other;
```

---

## Features (All Users — No Free Tier)

No free/pro split. All features are available to all users after one-time purchase.

| Feature                             | Included |
| ----------------------------------- | -------- |
| Expense logging (text)              | ✓        |
| Unlimited history                   | ✓        |
| Multiple accounts                   | ✓        |
| AI weekly insights + shareable card | ✓        |
| Subscriptions tracker               | ✓        |
| Per-category budget tracking        | ✓        |
| Receipt photo scanning              | ✓        |
| Voice logging                       | ✓        |
| CSV export                          | ✓        |
| Spending personality report         | ✓        |
| Conversational AI assistant         | ✓        |
| Cross-device sync                   | ✓        |
| iOS home screen widget              | ✓        |
| Year-end Wrapped card               | ✓        |

---

## Notification Triggers

Logic in `lib/notifications/triggers.ts`.

| Trigger          | Condition                                   |
| ---------------- | ------------------------------------------- |
| Budget warning   | Category reaches 80% of limit               |
| Subscription due | Day before next_due                         |
| Weekly recap     | Every Sunday morning                        |
| Log nudge        | No entry in 24h during typical active hours |
| Payday reminder  | Day after payday                            |
| Unused sub       | No usage logs for 4+ weeks                  |

---

## Conventions & Rules

### File naming

- **Screens:** kebab-case (`ai-chat.tsx`)
- **Components:** kebab-case files, PascalCase exports
- **Hooks:** `use-` prefix (`use-safe-to-spend.ts`)
- **Stores:** `-store` suffix (`transaction-store.ts`)
- **Lib modules:** kebab-case

### State management

- Zustand stores for global state — persisted to MMKV via `zustand/middleware`
- Local `useState` for UI-only state
- Convex `useQuery` only for Pro/signed-in users

### AI calls

- Never call AI providers directly from components
- Always go through `lib/ai/index.ts`
- All AI calls server-side via Convex Actions (API keys never in app bundle)

### Offline-first

- MMKV is always available — never block on network
- Optimistic-update Zustand store first
- Convex syncs in background for Pro users

### Security

- API keys live only in Convex Action env vars
- RevenueCat handles all billing
- Convex queries check `ctx.auth` for Pro/sync users

---

## Build & Run

```bash
npm install
npx expo start          # Expo Go (most features)
npx expo start --ios    # iOS simulator
eas build --profile development  # Dev build (widget, voice STT)
```

---

## Environment Variables

`.env.local` (never commit — each dev has their own copy):

```env
CONVEX_DEPLOYMENT=               # set automatically by npx convex dev
EXPO_PUBLIC_CONVEX_URL=          # set automatically — share this with teammates
EXPO_PUBLIC_REVENUECAT_ANDROID_KEY= # goog_... key from RevenueCat dashboard (Android app)
EXPO_PUBLIC_REVENUECAT_IOS_KEY=     # appl_... key — add when Apple Developer account is ready (v1.1)
# EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY= # not needed until v1.3
```

Convex env vars (set via `npx convex env set` — already configured):

```
GROQ_API_KEY=       ✓ set
OPENAI_API_KEY=     (set when needed)
ANTHROPIC_API_KEY=  (set when needed)
CLERK_SECRET_KEY=   (not needed until v1.3)
```

---

## Roadmap

| Version | Focus             | Key Work                                                                                                            |
| ------- | ----------------- | ------------------------------------------------------------------------------------------------------------------- |
| v1.0    | Play Store launch | Anonymous Convex backup, Convex Actions (Groq security), RevenueCat real products, privacy policy, production build |
| v1.1    | Retention         | iOS App Store launch, iOS widget, weekly recap card, spending personality, Year-end Wrapped                         |
| v1.2    | Intelligence      | Conversational AI assistant, voice logging, receipt OCR                                                             |
| v1.3    | Sync + Auth       | Clerk auth, anon ID → Clerk migration, cross-device sync, CSV export                                                |
| v2.0    | Platform          | GCash auto-import, Maya integration, PDF bank statement parsing, BIR reporting                                      |

---

## Notes for Claude

- App name is **Monke**, repo folder is **Fourplay**
- **Android (Play Store) is the launch target** — iOS App Store comes in v1.1 after Apple Developer account
- **No auth in v1.0** — all data tied to anonymous device UUID, synced to Convex. Clerk added in v1.3.
- **No shared/couples logging** — feature removed entirely
- **No savings goals** — feature removed entirely
- Filipino users — always consider: GCash, Maya, Jollibee, Tagalog-English
- **Core UX bet:** logging must feel like texting — never add friction
- `rawText` on transactions is sacred — never mutate it
- Tier 1 local parser is critical for cost control — expand seed dictionary aggressively
- Pro features must gracefully degrade (show paywall, not crash)
- Widget update (`lib/widget/update.ts`) must be called after every successful log
