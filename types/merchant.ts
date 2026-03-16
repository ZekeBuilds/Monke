export interface MerchantEntry {
  canonical: string;   // display name e.g. 'Jollibee'
  category: string;
  color: string;
  aliases: string[];   // lookup keys e.g. ['jollibee', 'jb', 'jolibee']
  priceMin?: number;
  priceMax?: number;
}
