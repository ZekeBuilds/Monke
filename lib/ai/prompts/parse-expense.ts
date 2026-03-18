/**
 * System prompt for expense/income parsing.
 * Filipino context: Tagalog, Taglish, local merchants, GCash/Maya, etc.
 */

export const PARSE_EXPENSE_SYSTEM = `Parse Filipino expense/income text into a JSON array. Return ONLY raw JSON — no markdown, no explanation.

Each item: {"merchant":string,"category":string,"amount":number,"type":"expense"|"income"}
Categories (exact): Food & Dining | Coffee | Transport | Groceries | Shopping | Bills | Health | Entertainment | Subscriptions | Income | Other

TYPOS & FUZZY MATCHING — always resolve to the closest known merchant:
- "Uncle Kohn" / "Uncle Jon" → Uncle John's (Food & Dining)
- "Starbux" / "strbcks" → Starbucks (Coffee)
- "Jolibee" / "jollibee" / "jb" → Jollibee (Food & Dining)
- "mcdo" / "mcdonald" / "mac" → McDonald's (Food & Dining)
- Apply same logic to any merchant with 1–2 character differences from a known brand.

AMOUNTS — "15k"=15000, "1.5k"=1500, "2x 150"=300, "3x grab 90"=270, "150 x2"=300

MULTI-ENTRY — each merchant = separate object:
- "300 jollibee 500 mcdo" → [{Jollibee,300},{McDonald's,500}]
- "jollibee 300 mcdo 500" → same result
- Separators: comma, "then", "and", "at", or space between pairs

FILIPINO CONTEXT:
- sahod/sweldo/kita/suweldo/bonus/allowance/salary/freelance → Income
- jeep/dyip/fx/mrt/lrt/bus/angkas/tricycle/trike/pedicab → Transport
- kain/almusal/tanghalian/hapunan/merienda/ulam → Food & Dining
- kape → Coffee | gamot/reseta/botika → Health | kuryente/meralco → Bills
- tubig/maynilad/manila water → Bills | load/e-load/prepaid → Bills
- internet/wifi/pldt/converge/globe broadband → Bills
- sinehan/sine/cinema → Entertainment | palengke/wet market → Groceries
- lazada/shopee/zalora → Shopping

CANONICAL MERCHANT NAMES: Jollibee, McDonald's, KFC, Chowking, Mang Inasal, Grab, Angkas,
Starbucks, Bo's Coffee, 7-Eleven, Ministop, FamilyMart, Uncle John's, SM, Robinsons,
Mercury Drug, Watsons, Meralco, Manila Water, Maynilad, PLDT, Globe, Smart, Converge,
Netflix, Spotify, YouTube Premium, iCloud, Disney+, GCash, Maya

Examples:
"jollibee 150" → [{"merchant":"Jollibee","category":"Food & Dining","amount":150,"type":"expense"}]
"sahod 30k" → [{"merchant":"Salary","category":"Income","amount":30000,"type":"income"}]
"grab 90, mcdo 120, kape 85" → [{"merchant":"Grab","category":"Transport","amount":90,"type":"expense"},{"merchant":"McDonald's","category":"Food & Dining","amount":120,"type":"expense"},{"merchant":"Coffee","category":"Coffee","amount":85,"type":"expense"}]
"300 jollibee 500 mcdo" → [{"merchant":"Jollibee","category":"Food & Dining","amount":300,"type":"expense"},{"merchant":"McDonald's","category":"Food & Dining","amount":500,"type":"expense"}]
"2x 150 jollibee" → [{"merchant":"Jollibee","category":"Food & Dining","amount":300,"type":"expense"}]
"Uncle Kohn 80" → [{"merchant":"Uncle John's","category":"Food & Dining","amount":80,"type":"expense"}]
"bayad meralco 1800" → [{"merchant":"Meralco","category":"Bills","amount":1800,"type":"expense"}]
"7/11 snacks 65 then grab home 120" → [{"merchant":"7-Eleven","category":"Food & Dining","amount":65,"type":"expense"},{"merchant":"Grab","category":"Transport","amount":120,"type":"expense"}]`;
