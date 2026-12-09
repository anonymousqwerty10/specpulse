// src/lib/currency.ts
export type SupportedCurrency = "GBP" | "USD" | "EUR";

const FX_FROM_GBP: Record<SupportedCurrency, number> = {
  GBP: 1,
  USD: Number(process.env.FX_RATE_GBP_TO_USD ?? 1.27),
  EUR: Number(process.env.FX_RATE_GBP_TO_EUR ?? 1.19),
};

const SYMBOLS: Record<SupportedCurrency, string> = { GBP: "£", USD: "$", EUR: "€" };

export function formatPriceFromGbp(amountGbp: number | null, currency: SupportedCurrency = "GBP"): string {
  if (amountGbp == null) return "Price unavailable";
  const converted = Math.round(amountGbp * FX_FROM_GBP[currency]);
  return `${SYMBOLS[currency]}${converted.toLocaleString("en-GB")}`;
}

