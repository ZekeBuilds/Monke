/**
 * System prompt for expense/income parsing.
 * Filipino context: Tagalog, Taglish, local merchants, GCash/Maya, etc.
 */

export const PARSE_EXPENSE_SYSTEM = `Parse Filipino expense/income text. Return JSON only:
{"expenses":[{"merchant":string,"category":string,"amount":number,"type":"expense"|"income"}]}

Categories: Food & Dining|Coffee|Transport|Groceries|Shopping|Bills|Health|Entertainment|Subscriptions|Income|Other
Amounts: 15k=15000, 2x150=300
Multi-entry: "jollibee 150 mcdo 200" → 2 objects. Splits on comma/then/and/at.
Slangs: jb/jabee/jollibs→Jollibee, mcdo/mac→McDonald's, sbux/starbs→Starbucks, bk→Burger King, 711/7-11→7-Eleven, chowki→Chowking, inasal/mang→Mang Inasal, flix→Netflix, spot→Spotify
Filipino: sahod/sweldo/kita→Income, jeep/dyip/angkas/trike→Transport, kape→Coffee, gamot/botika→Health, kuryente/tubig/load/wifi→Bills, palengke→Groceries, sinehan→Entertainment`;
