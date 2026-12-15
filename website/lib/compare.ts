/*
 * "Card A vs Card B" SEO comparison pages.
 * URL: /compare/<idA>-vs-<idB>  (e.g. /compare/hdfc-millennia-vs-sbi-cashback)
 * Card ids contain hyphens but never the literal "-vs-", so we split on that.
 */

// Popular head-to-head pairs — pre-rendered for SEO. Baaki pairs on-demand render hote hain.
export const COMPARE_PAIRS: [string, string][] = [
  ["hdfc-millennia", "sbi-cashback"],
  ["amazon-pay-icici", "sbi-cashback"],
  ["hdfc-millennia", "amazon-pay-icici"],
  ["flipkart-axis", "amazon-pay-icici"],
  ["axis-magnus", "axis-atlas"],
  ["hdfc-infinia", "axis-magnus"],
  ["hdfc-infinia", "axis-atlas"],
  ["hdfc-regalia-gold", "hdfc-millennia"],
  ["axis-ace", "hdfc-millennia"],
  ["sbi-cashback", "flipkart-axis"],
  ["icici-coral", "sbi-simplyclick"],
  ["idfc-first-wealth", "idfc-first-select"],
  ["hdfc-pixel-play", "amazon-pay-icici"],
  ["hsbc-cashback", "sbi-cashback"],
  ["hdfc-swiggy", "amazon-pay-icici"],
  ["hdfc-swiggy", "sbi-cashback"],
  ["tataneu-infinity-hdfc", "jupiter-edge-csb"],
  ["scapia-federal", "axis-atlas"],
  ["axis-ace", "amazon-pay-icici"],
  ["axis-ace", "sbi-cashback"],
  ["axis-airtel", "sbi-cashback"],
  ["hdfc-regalia-gold", "axis-atlas"],
  ["amex-platinum-travel", "axis-atlas"],
  ["hdfc-swiggy", "hdfc-millennia"],
  ["hdfc-diners-black", "hdfc-infinia"],
  ["scapia-federal", "ixigo-au"],
  ["icici-sapphiro", "hdfc-regalia-gold"],
  ["kiwi-sbm", "tataneu-infinity-hdfc"],
  ["sbi-simplyclick", "amazon-pay-icici"],
  ["sbi-bpcl-octane", "idfc-first-hpcl-power"],
  ["onecard", "idfc-first-millennia"],
  ["hdfc-swiggy", "axis-airtel"],
  ["hsbc-cashback", "hdfc-swiggy"],
  ["hsbc-cashback", "axis-airtel"],
  ["sbi-cashback", "tataneu-infinity-hdfc"],
  ["hdfc-millennia", "hsbc-cashback"],
  ["hdfc-diners-black", "axis-atlas"],
  ["scapia-federal", "hdfc-regalia-gold"],
  ["kiwi-sbm", "jupiter-edge-csb"],
  // Head-to-heads among the most searched cards (Semrush India, Dec 2026: Tata Neu 49.5k,
  // Amazon Pay ICICI 40.5k, SBI Cashback 33.1k, Millennia 22.2k, Flipkart Axis 8.1k a month).
  ["tataneu-infinity-hdfc", "amazon-pay-icici"],
  ["tataneu-infinity-hdfc", "hdfc-millennia"],
  ["tataneu-infinity-hdfc", "flipkart-axis"],
  ["hdfc-tataneu-plus", "tataneu-infinity-hdfc"],
  ["kotak-cashback-plus", "sbi-cashback"],
  ["kotak-cashback-plus", "hdfc-swiggy"],
  ["hsbc-cashback", "amazon-pay-icici"],
  ["axis-airtel", "amazon-pay-icici"],
  ["flipkart-axis", "hdfc-swiggy"],
  ["onecard", "amazon-pay-icici"],
  ["icici-hpcl-super-saver", "sbi-bpcl-octane"],
  ["axis-indianoil", "sbi-bpcl-octane"],
  ["sbi-irctc-platinum", "irctc-axis"],
];

export function pairToSlug(a: string, b: string): string {
  return `${a}-vs-${b}`;
}

export function parsePair(slug: string): [string, string] | null {
  const parts = slug.split("-vs-");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  return [parts[0], parts[1]];
}
