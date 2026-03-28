/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as accounts from "../accounts.js";
import type * as actions_forecastExplain from "../actions/forecastExplain.js";
import type * as actions_parseEntry from "../actions/parseEntry.js";
import type * as actions_prompts_insights from "../actions/prompts/insights.js";
import type * as actions_prompts_parseExpense from "../actions/prompts/parseExpense.js";
import type * as actions_prompts_wrapped from "../actions/prompts/wrapped.js";
import type * as actions_scanReceipt from "../actions/scanReceipt.js";
import type * as actions_transcribeAudio from "../actions/transcribeAudio.js";
import type * as actions_weeklyRecap from "../actions/weeklyRecap.js";
import type * as actions_wrapped from "../actions/wrapped.js";
import type * as budgets from "../budgets.js";
import type * as merchantCache from "../merchantCache.js";
import type * as profiles from "../profiles.js";
import type * as subscriptions from "../subscriptions.js";
import type * as transactions from "../transactions.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  accounts: typeof accounts;
  "actions/forecastExplain": typeof actions_forecastExplain;
  "actions/parseEntry": typeof actions_parseEntry;
  "actions/prompts/insights": typeof actions_prompts_insights;
  "actions/prompts/parseExpense": typeof actions_prompts_parseExpense;
  "actions/prompts/wrapped": typeof actions_prompts_wrapped;
  "actions/scanReceipt": typeof actions_scanReceipt;
  "actions/transcribeAudio": typeof actions_transcribeAudio;
  "actions/weeklyRecap": typeof actions_weeklyRecap;
  "actions/wrapped": typeof actions_wrapped;
  budgets: typeof budgets;
  merchantCache: typeof merchantCache;
  profiles: typeof profiles;
  subscriptions: typeof subscriptions;
  transactions: typeof transactions;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
