import type { MerchantEntry } from "@/types";
import { S } from "./theme";

// ─── Merchant Seed Dictionary ─────────────────────────────────────────────────
// 100+ pre-seeded Filipino merchants for Tier 1 local parsing.
// aliases are lowercase lookup keys (handle typos, abbreviations, Taglish).

export const MERCHANTS_SEED: MerchantEntry[] = [
  // ─── Food & Dining ────────────────────────────────────────────────────────

  {
    canonical: "Jollibee",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["jollibee", "jolibee", "jb", "jollibee ph", "jabee", "jollibs", "jollabs", "j-bee"],
  },

  {
    canonical: "McDonald's",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["mcdo", "mcdonalds", "mcdonald's", "mcdonald", "mac", "mcd", "macs"],
  },

  {
    canonical: "KFC",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["kfc", "kentucky", "kentucky fried chicken"],
  },

  {
    canonical: "Chowking",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["chowking", "chow king", "chow", "chowki", "ck"],
  },

  {
    canonical: "Mang Inasal",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["mang inasal", "mang", "inasal", "manginasal", "mi", "inasalan"],
  },

  {
    canonical: "Greenwich",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["greenwich", "greenwich pizza"],
  },

  {
    canonical: "Burger King",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["burger king", "burgerking", "bk", "burger"],
  },

  {
    canonical: "Wendy's",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["wendys", "wendy's", "wendy"],
  },

  {
    canonical: "Pizza Hut",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["pizza hut", "pizzahut", "pizza"],
  },

  {
    canonical: "Shakey's",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["shakey's", "shakeys", "shakey"],
  },

  {
    canonical: "Bonchon",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["bonchon", "bon chon"],
  },

  {
    canonical: "Popeyes",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["popeyes", "popeye"],
  },

  {
    canonical: "Zark's Burgers",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["zarks", "zark's", "zark", "zarks burgers"],
  },

  {
    canonical: "Pancake House",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["pancake house", "pancakehouse", "pancake"],
  },

  {
    canonical: "Max's Restaurant",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["max's", "maxs", "max's restaurant"],
  },

  {
    canonical: "Tokyo Tokyo",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["tokyo tokyo", "tokyo"],
  },

  {
    canonical: "Yoshinoya",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["yoshinoya", "yoshinoya ph"],
  },

  {
    canonical: "Army Navy",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["army navy", "armynavy"],
  },

  {
    canonical: "Uncle John's",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["uncle john", "uncle john's", "uncle johns", "unc john", "uncle jon", "uncle kohn", "uncle jhon"],
  },

  {
    canonical: "Ministop",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["ministop", "mini stop"],
  },

  {
    canonical: "7-Eleven",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["7eleven", "7-eleven", "711", "7-11", "seven eleven"],
  },

  {
    canonical: "FamilyMart",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["familymart", "family mart", "family"],
  },

  {
    canonical: "Lawson",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["lawson"],
  },

  {
    canonical: "Tropical Hut",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["tropical hut", "tropicalhut", "tropical"],
  },

  {
    canonical: "Goldilocks",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["goldilocks", "goldi"],
  },

  {
    canonical: "Red Ribbon",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["red ribbon", "redribbon"],
  },

  {
    canonical: "manam",
    category: "Food & Dining",
    color: S.dotRed,
    aliases: ["manam"],
  },

  // ─── Coffee ───────────────────────────────────────────────────────────────

  {
    canonical: "Starbucks",
    category: "Coffee",
    color: S.dotAmber,
    aliases: ["starbucks", "sbux", "starbuck", "starbs", "starbux", "strbcks"],
  },

  {
    canonical: "Bo's Coffee",
    category: "Coffee",
    color: S.dotAmber,
    aliases: ["bo's coffee", "bo's", "bos coffee", "bos"],
  },

  {
    canonical: "Tim Hortons",
    category: "Coffee",
    color: S.dotAmber,
    aliases: ["tim hortons", "timhortons", "tim horton"],
  },

  {
    canonical: "The Coffee Bean",
    category: "Coffee",
    color: S.dotAmber,
    aliases: [
      "coffee bean",
      "thecoffeebean",
      "cbtl",
      "coffee bean and tea leaf",
    ],
  },

  {
    canonical: "Figaro",
    category: "Coffee",
    color: S.dotAmber,
    aliases: ["figaro", "figaro coffee"],
  },

  {
    canonical: "Dunkin",
    category: "Coffee",
    color: S.dotAmber,
    aliases: ["dunkin", "dunkin'", "dunkin donuts", "dunkin doughnuts"],
  },

  {
    canonical: "Toby's Estate",
    category: "Coffee",
    color: S.dotAmber,
    aliases: ["toby's estate", "toby's", "tobys", "tobys estate"],
  },

  {
    canonical: "Gong Cha",
    category: "Coffee",
    color: S.dotAmber,
    aliases: ["gong cha", "gongcha"],
  },

  {
    canonical: "Chatime",
    category: "Coffee",
    color: S.dotAmber,
    aliases: ["chatime", "cha time"],
  },

  {
    canonical: "Tiger Sugar",
    category: "Coffee",
    color: S.dotAmber,
    aliases: ["tiger sugar", "tigersugar"],
  },

  {
    canonical: "Macao Imperial",
    category: "Coffee",
    color: S.dotAmber,
    aliases: ["macao imperial", "macao", "macaoimperial"],
  },

  // ─── Transport ────────────────────────────────────────────────────────────

  {
    canonical: "Grab",
    category: "Transport",
    color: S.dotBlue,
    aliases: ["grab", "grab car", "grabcar", "grab taxi", "grab food"],
  },

  {
    canonical: "Angkas",
    category: "Transport",
    color: S.dotBlue,
    aliases: ["angkas"],
  },

  {
    canonical: "JoyRide",
    category: "Transport",
    color: S.dotBlue,
    aliases: ["joyride", "joy ride"],
  },

  {
    canonical: "Move It",
    category: "Transport",
    color: S.dotBlue,
    aliases: ["move it", "moveit"],
  },

  {
    canonical: "LRT",
    category: "Transport",
    color: S.dotBlue,
    aliases: ["lrt", "lrt1", "lrt 1", "lrt2", "lrt 2", "light rail"],
  },

  {
    canonical: "MRT",
    category: "Transport",
    color: S.dotBlue,
    aliases: ["mrt", "mrt3", "mrt 3", "metro rail"],
  },

  {
    canonical: "PNR",
    category: "Transport",
    color: S.dotBlue,
    aliases: ["pnr", "philippine national railways"],
  },

  {
    canonical: "Beep Card",
    category: "Transport",
    color: S.dotBlue,
    aliases: ["beep", "beep card", "beepcard"],
  },

  {
    canonical: "Jeepney",
    category: "Transport",
    color: S.dotBlue,
    aliases: ["jeep", "jeepney", "dyip"],
  },

  {
    canonical: "Tricycle",
    category: "Transport",
    color: S.dotBlue,
    aliases: ["trike", "tricycle", "pedicab"],
  },

  {
    canonical: "Bus",
    category: "Transport",
    color: S.dotBlue,
    aliases: ["bus", "aircon bus", "uv express", "uv", "fx"],
  },

  // ─── Groceries ────────────────────────────────────────────────────────────

  {
    canonical: "SM Supermarket",
    category: "Groceries",
    color: S.dotGreen,
    aliases: ["sm supermarket", "sm super", "smsupermarket", "sm market"],
  },

  {
    canonical: "Robinsons Supermarket",
    category: "Groceries",
    color: S.dotGreen,
    aliases: ["robinsons supermarket", "robinsons", "robinson"],
  },

  {
    canonical: "Puregold",
    category: "Groceries",
    color: S.dotGreen,
    aliases: ["puregold", "pure gold", "puregold jr"],
  },

  {
    canonical: "Shopwise",
    category: "Groceries",
    color: S.dotGreen,
    aliases: ["shopwise", "shop wise"],
  },

  {
    canonical: "Walter Mart",
    category: "Groceries",
    color: S.dotGreen,
    aliases: ["walter mart", "waltermart"],
  },

  {
    canonical: "Rustan's",
    category: "Groceries",
    color: S.dotGreen,
    aliases: ["rustan's", "rustans", "rustan"],
  },

  {
    canonical: "S&R",
    category: "Groceries",
    color: S.dotGreen,
    aliases: ["s&r", "snr", "s and r", "s&r membership"],
  },

  {
    canonical: "Landers",
    category: "Groceries",
    color: S.dotGreen,
    aliases: ["landers", "landers superstore"],
  },

  {
    canonical: "AllDay Supermarket",
    category: "Groceries",
    color: S.dotGreen,
    aliases: ["allday", "all day", "allday supermarket"],
  },

  {
    canonical: "Metro Supermarket",
    category: "Groceries",
    color: S.dotGreen,
    aliases: ["metro supermarket", "metro gaisano", "metro"],
  },

  {
    canonical: "The Landmark",
    category: "Groceries",
    color: S.dotGreen,
    aliases: ["landmark grocery", "landmark supermarket"],
  },

  // ─── Shopping ─────────────────────────────────────────────────────────────

  {
    canonical: "Lazada",
    category: "Shopping",
    color: S.dotPurple,
    aliases: ["lazada", "lazada ph"],
  },

  {
    canonical: "Shopee",
    category: "Shopping",
    color: S.dotPurple,
    aliases: ["shopee", "shopee ph"],
  },

  {
    canonical: "Zalora",
    category: "Shopping",
    color: S.dotPurple,
    aliases: ["zalora", "zalora ph"],
  },

  {
    canonical: "Uniqlo",
    category: "Shopping",
    color: S.dotPurple,
    aliases: ["uniqlo"],
  },

  {
    canonical: "H&M",
    category: "Shopping",
    color: S.dotPurple,
    aliases: ["h&m", "hm", "h and m"],
  },

  {
    canonical: "Zara",
    category: "Shopping",
    color: S.dotPurple,
    aliases: ["zara"],
  },

  {
    canonical: "National Bookstore",
    category: "Shopping",
    color: S.dotPurple,
    aliases: ["national bookstore", "nbs", "national book store"],
  },

  {
    canonical: "Fully Booked",
    category: "Shopping",
    color: S.dotPurple,
    aliases: ["fully booked", "fullybooked"],
  },

  {
    canonical: "True Value",
    category: "Shopping",
    color: S.dotPurple,
    aliases: ["true value", "truevalue"],
  },

  {
    canonical: "ACE Hardware",
    category: "Shopping",
    color: S.dotPurple,
    aliases: ["ace hardware", "ace", "ace store"],
  },

  {
    canonical: "SM Department Store",
    category: "Shopping",
    color: S.dotPurple,
    aliases: ["sm dept", "sm department", "sm department store"],
  },

  // ─── Bills ────────────────────────────────────────────────────────────────

  {
    canonical: "Meralco",
    category: "Bills",
    color: S.dotBlack,
    aliases: ["meralco", "meralco bill"],
  },

  {
    canonical: "Maynilad",
    category: "Bills",
    color: S.dotBlack,
    aliases: ["maynilad", "maynilad water"],
  },

  {
    canonical: "Manila Water",
    category: "Bills",
    color: S.dotBlack,
    aliases: ["manila water", "manilawater"],
  },

  {
    canonical: "PLDT",
    category: "Bills",
    color: S.dotBlack,
    aliases: ["pldt", "pldt home", "pldt fibr"],
  },

  {
    canonical: "Globe",
    category: "Bills",
    color: S.dotBlack,
    aliases: ["globe", "globe telecom", "globe at home"],
  },

  {
    canonical: "Smart",
    category: "Bills",
    color: S.dotBlack,
    aliases: ["smart", "smart telecom", "smart bro", "smartbro"],
  },

  {
    canonical: "DITO",
    category: "Bills",
    color: S.dotBlack,
    aliases: ["dito", "dito telecom", "dito sim"],
  },

  {
    canonical: "Converge",
    category: "Bills",
    color: S.dotBlack,
    aliases: ["converge", "converge ict", "convergex"],
  },

  {
    canonical: "Sky Cable",
    category: "Bills",
    color: S.dotBlack,
    aliases: ["sky", "skycable", "sky cable", "sky broadband"],
  },

  {
    canonical: "Cignal",
    category: "Bills",
    color: S.dotBlack,
    aliases: ["cignal", "cignal tv"],
  },

  // ─── Health ───────────────────────────────────────────────────────────────

  {
    canonical: "Mercury Drug",
    category: "Health",
    color: S.dotGreen,
    aliases: ["mercury drug", "mercury", "mercurydrug"],
  },

  {
    canonical: "Watsons",
    category: "Health",
    color: S.dotGreen,
    aliases: ["watsons", "watson", "watsons ph"],
  },

  {
    canonical: "Rose Pharmacy",
    category: "Health",
    color: S.dotGreen,
    aliases: ["rose pharmacy", "rose", "rosepharmacy"],
  },

  {
    canonical: "Generika",
    category: "Health",
    color: S.dotGreen,
    aliases: ["generika", "generika pharmacy"],
  },

  {
    canonical: "The Generics Pharmacy",
    category: "Health",
    color: S.dotGreen,
    aliases: ["tgp", "the generics pharmacy", "generics pharmacy"],
  },

  {
    canonical: "Medocare",
    category: "Health",
    color: S.dotGreen,
    aliases: ["medocare", "medo"],
  },

  // ─── Entertainment ────────────────────────────────────────────────────────

  {
    canonical: "SM Cinema",
    category: "Entertainment",
    color: S.dotPurple,
    aliases: ["sm cinema", "smcinema", "sm movies"],
  },

  {
    canonical: "Ayala Cinemas",
    category: "Entertainment",
    color: S.dotPurple,
    aliases: ["ayala cinema", "ayala cinemas", "cinema"],
  },

  {
    canonical: "KTX.ph",
    category: "Entertainment",
    color: S.dotPurple,
    aliases: ["ktx", "ktx.ph"],
  },

  {
    canonical: "Steam",
    category: "Entertainment",
    color: S.dotPurple,
    aliases: ["steam", "steam store", "steam wallet"],
  },

  {
    canonical: "PlayStation Store",
    category: "Entertainment",
    color: S.dotPurple,
    aliases: ["psn", "playstation", "ps store", "playstation store", "ps5"],
  },

  // ─── Subscriptions ────────────────────────────────────────────────────────

  {
    canonical: "Netflix",
    category: "Subscriptions",
    color: S.dotRed,
    aliases: ["netflix", "netflix ph", "flix"],
  },

  {
    canonical: "Spotify",
    category: "Subscriptions",
    color: S.dotGreen,
    aliases: ["spotify", "spotify ph", "spotify premium", "spot"],
  },

  {
    canonical: "YouTube Premium",
    category: "Subscriptions",
    color: S.dotRed,
    aliases: ["youtube premium", "yt premium", "youtube"],
  },

  {
    canonical: "Apple Music",
    category: "Subscriptions",
    color: S.dotBlack,
    aliases: ["apple music", "applemusic"],
  },

  {
    canonical: "iCloud",
    category: "Subscriptions",
    color: S.dotBlue,
    aliases: ["icloud", "icloud+", "icloud storage"],
  },

  {
    canonical: "Adobe CC",
    category: "Subscriptions",
    color: S.dotRed,
    aliases: ["adobe", "adobe cc", "adobe creative cloud", "creative cloud"],
  },

  {
    canonical: "Microsoft 365",
    category: "Subscriptions",
    color: S.dotBlue,
    aliases: ["microsoft 365", "ms365", "office 365", "microsoft office"],
  },

  {
    canonical: "Canva Pro",
    category: "Subscriptions",
    color: S.dotBlue,
    aliases: ["canva", "canva pro"],
  },

  {
    canonical: "Disney+",
    category: "Subscriptions",
    color: S.dotBlue,
    aliases: ["disney", "disney plus", "disneyplus"],
  },

  {
    canonical: "HBO Go",
    category: "Subscriptions",
    color: S.dotPurple,
    aliases: ["hbo go", "hbogo", "hbo"],
  },

  {
    canonical: "Vivamax",
    category: "Subscriptions",
    color: S.dotRed,
    aliases: ["vivamax", "viva max"],
  },

  // ─── Transfer / Digital Wallets ───────────────────────────────────────────

  {
    canonical: "GCash",
    category: "Transfer",
    color: S.dotBlue,
    aliases: ["gcash", "g-cash", "gcash send", "gcash transfer"],
  },

  {
    canonical: "Maya",
    category: "Transfer",
    color: S.dotGreen,
    aliases: ["maya", "paymaya", "pay maya"],
  },

  {
    canonical: "BDO",
    category: "Transfer",
    color: S.dotBlue,
    aliases: ["bdo", "banco de oro", "bdo unibank"],
  },

  {
    canonical: "BPI",
    category: "Transfer",
    color: S.dotRed,
    aliases: ["bpi", "bank of the philippine islands", "bpi bank"],
  },

  {
    canonical: "UnionBank",
    category: "Transfer",
    color: S.dotPurple,
    aliases: ["unionbank", "union bank", "ub"],
  },

  {
    canonical: "Metrobank",
    category: "Transfer",
    color: S.dotBlue,
    aliases: ["metrobank", "metro bank", "mbt"],
  },

  {
    canonical: "Security Bank",
    category: "Transfer",
    color: S.dotRed,
    aliases: ["security bank", "securitybank", "secbank"],
  },

  {
    canonical: "RCBC",
    category: "Transfer",
    color: S.dotAmber,
    aliases: ["rcbc", "rizal commercial", "rcbc bankard"],
  },

  {
    canonical: "Landbank",
    category: "Transfer",
    color: S.dotGreen,
    aliases: ["landbank", "land bank", "lbp"],
  },

  {
    canonical: "Seabank",
    category: "Transfer",
    color: S.dotBlue,
    aliases: ["seabank", "sea bank"],
  },

  {
    canonical: "CIMB",
    category: "Transfer",
    color: S.dotRed,
    aliases: ["cimb", "cimb bank", "cimb ph"],
  },

  {
    canonical: "GoTyme",
    category: "Transfer",
    color: S.dotGreen,
    aliases: ["gotyme", "go tyme", "tyme"],
  },

  {
    canonical: "Tonik",
    category: "Transfer",
    color: S.dotPurple,
    aliases: ["tonik", "tonik bank"],
  },
];

// ─── Flat lookup map: alias → MerchantEntry ───────────────────────────────────
// Used by Tier 1 parser for O(1) lookups.

export const MERCHANT_LOOKUP: Record<string, MerchantEntry> = {};
for (const entry of MERCHANTS_SEED) {
  for (const alias of entry.aliases) {
    MERCHANT_LOOKUP[alias] = entry;
  }
}
